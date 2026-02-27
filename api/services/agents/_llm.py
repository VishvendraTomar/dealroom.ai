import json
import re
from typing import AsyncGenerator

import httpx

from config import OPENROUTER_BASE_URL, MODEL_MAIN, MODEL_FAST, settings


def extract_json(text: str) -> dict:
    """Extract JSON from LLM response, handling preamble text and code blocks.

    Tries multiple strategies:
    1. Direct json.loads (pure JSON response)
    2. ```json ... ``` or ``` ... ``` code blocks
    3. First '{' to last '}' substring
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
        try:
            return json.loads(stripped[first : last + 1])
        except (json.JSONDecodeError, ValueError):
            pass

    snippet = stripped[:200] + ("..." if len(stripped) > 200 else "")
    raise ValueError(f"Could not extract JSON from LLM response: {snippet}")


async def call_llm(
    system_prompt: str,
    user_content: str,
    model: str = MODEL_FAST,
) -> str:
    """Non-streaming LLM call. Returns the full response text."""
    chunks: list[str] = []
    async for chunk in call_llm_streaming(system_prompt, user_content, model):
        chunks.append(chunk)
    return "".join(chunks)


async def call_llm_streaming(
    system_prompt: str,
    user_content: str,
    model: str = MODEL_MAIN,
) -> AsyncGenerator[str, None]:
    """Call OpenRouter with streaming. Yields text chunks."""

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
    }

    timeout = httpx.Timeout(connect=10, read=30, write=10, pool=10)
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
                    import json
                    chunk = json.loads(data)
                    delta = chunk.get("choices", [{}])[0].get("delta", {})
                    content = delta.get("content", "")
                    if content:
                        yield content
                except Exception:
                    continue
