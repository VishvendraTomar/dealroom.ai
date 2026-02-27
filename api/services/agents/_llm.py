from typing import AsyncGenerator

import httpx

from config import OPENROUTER_BASE_URL, MODEL_MAIN, MODEL_FAST, settings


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
