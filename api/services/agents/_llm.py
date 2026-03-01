import json
import logging
import re
import time
from typing import AsyncGenerator

import httpx

from config import OPENROUTER_BASE_URL, MODEL_MAIN, MODEL_FAST, settings

logger = logging.getLogger(__name__)


def _repair_truncated_json(text: str) -> str:
    """Try to repair truncated JSON by closing open brackets/braces.

    When an LLM response is cut off mid-JSON, the result has unmatched
    opening brackets.  Walk the string tracking nesting depth and append
    the necessary closing characters.
    """
    in_string = False
    escape = False
    stack: list[str] = []

    for ch in text:
        if escape:
            escape = False
            continue
        if ch == "\\":
            if in_string:
                escape = True
            continue
        if ch == '"':
            in_string = not in_string
            continue
        if in_string:
            continue
        if ch in ("{", "["):
            stack.append("}" if ch == "{" else "]")
        elif ch in ("}", "]"):
            if stack:
                stack.pop()

    if not stack:
        return text  # Already balanced

    # Strip any trailing partial value (e.g. a dangling comma or unfinished string)
    cleaned = text.rstrip()
    # Remove trailing comma if present (common in truncated arrays/objects)
    if cleaned and cleaned[-1] == ",":
        cleaned = cleaned[:-1]
    # If we're mid-string (unmatched quote), close it
    quote_count = cleaned.count('"') - cleaned.count('\\"')
    if quote_count % 2 != 0:
        cleaned += '"'

    # Close open brackets in reverse order
    cleaned += "".join(reversed(stack))
    return cleaned


def extract_json(text: str) -> dict:
    """Extract JSON from LLM response, handling preamble text and code blocks.

    Tries multiple strategies:
    1. Direct json.loads (pure JSON response)
    2. ```json ... ``` or ``` ... ``` code blocks
    3. First '{' to last '}' substring
    4. Repair truncated JSON (close unmatched brackets)
    """
    stripped = text.strip()

    # Strategy 1: direct parse
    try:
        return json.loads(stripped)
    except (json.JSONDecodeError, ValueError):
        pass

    # Strategy 2: extract from markdown code blocks
    m = re.search(r"```(?:json)?\s*\n?(.*?)```", stripped, re.DOTALL)
    if m:
        try:
            return json.loads(m.group(1).strip())
        except (json.JSONDecodeError, ValueError):
            pass

    # Strategy 3: first '{' to last '}'
    first = stripped.find("{")
    last = stripped.rfind("}")
    if first != -1 and last > first:
        candidate = stripped[first : last + 1]
        try:
            return json.loads(candidate)
        except (json.JSONDecodeError, ValueError):
            pass

    # Strategy 4: repair truncated JSON (response cut off mid-stream)
    if first != -1:
        tail = stripped[first:]
        repaired = _repair_truncated_json(tail)
        try:
            return json.loads(repaired)
        except (json.JSONDecodeError, ValueError):
            pass

    snippet = stripped[:200] + ("..." if len(stripped) > 200 else "")
    raise ValueError(f"Could not extract JSON from LLM response: {snippet}")


async def call_llm_vision(
    prompt: str,
    image_base64: str,
    mime_type: str = "image/png",
    model: str = MODEL_MAIN,
    max_tokens: int = 4096,
) -> str:
    """Call GPT-4o with an image (vision). Returns the full response text."""
    headers = {
        "Authorization": f"Bearer {settings.OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://dealroom.ai",
        "X-Title": "dealroom.ai",
    }

    payload = {
        "model": model,
        "messages": [
            {
                "role": "user",
                "content": [
                    {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{image_base64}"}},
                    {"type": "text", "text": prompt},
                ],
            }
        ],
        "max_tokens": max_tokens,
        "temperature": 0.2,
    }

    logger.info("LLM vision call: model=%s max_tokens=%d prompt_len=%d", model, max_tokens, len(prompt))

    timeout = httpx.Timeout(connect=15, read=120, write=15, pool=15)
    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(
            f"{OPENROUTER_BASE_URL}/chat/completions",
            json=payload,
            headers=headers,
        )
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"]


async def call_llm(
    system_prompt: str,
    user_content: str,
    model: str = MODEL_FAST,
    max_tokens: int = 4096,
    json_mode: bool = False,
) -> str:
    """Non-streaming LLM call. Returns the full response text."""
    chunks: list[str] = []
    async for chunk in call_llm_streaming(system_prompt, user_content, model, max_tokens=max_tokens, json_mode=json_mode):
        chunks.append(chunk)
    return "".join(chunks)


async def call_llm_streaming(
    system_prompt: str,
    user_content: str,
    model: str = MODEL_MAIN,
    max_tokens: int = 4096,
    json_mode: bool = False,
) -> AsyncGenerator[str, None]:
    """Call OpenRouter with streaming. Yields text chunks.

    Args:
        max_tokens: Maximum output tokens. Use 16384 for large JSON outputs.
        json_mode: If True, set response_format to json_object (GPT-4o).
    """

    headers = {
        "Authorization": f"Bearer {settings.OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://dealroom.ai",
        "X-Title": "dealroom.ai",
    }

    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_content},
        ],
        "stream": True,
        "temperature": 0.3,
        "max_tokens": max_tokens,
    }

    if json_mode:
        payload["response_format"] = {"type": "json_object"}

    prompt_chars = len(system_prompt) + len(user_content)
    logger.info(
        "[LLM] START model=%s max_tokens=%d json_mode=%s input_chars=%d (~%d tokens)",
        model, max_tokens, json_mode, prompt_chars, prompt_chars // 4,
    )
    t_llm = time.monotonic()

    timeout = httpx.Timeout(connect=15, read=120, write=15, pool=15)
    async with httpx.AsyncClient(timeout=timeout) as client:
        async with client.stream(
            "POST",
            f"{OPENROUTER_BASE_URL}/chat/completions",
            json=payload,
            headers=headers,
        ) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if not line.startswith("data: "):
                    continue
                data = line[6:]
                if data == "[DONE]":
                    break
                try:
                    chunk = json.loads(data)
                    delta = chunk.get("choices", [{}])[0].get("delta", {})
                    content = delta.get("content", "")
                    if content:
                        yield content
                except Exception:
                    continue
    logger.info(
        "[LLM] DONE model=%s | %.1fs",
        model, time.monotonic() - t_llm,
    )
