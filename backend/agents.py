"""
ExamForge AI — Python Agentic AI Proxy & PDF Text Extractor
Uses Python standard library only (zero required pip installs).
Optional: install `pypdf` for rich PDF text extraction.
"""

import json
import os
import urllib.request
import urllib.error


def extract_text_from_file(filepath: str, ext: str) -> str:
    ext = ext.lower().lstrip(".")
    if ext in ("txt", "md", "csv", "json"):
        try:
            with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
                return f.read(15000)
        except OSError:
            return ""

    if ext == "pdf":
        # Optional pypdf support
        try:
            from pypdf import PdfReader  # type: ignore
            reader = PdfReader(filepath)
            pages = [page.extract_text() or "" for page in reader.pages[:25]]
            text = "\n\n".join(pages).strip()
            if text:
                return text[:15000]
        except Exception:
            pass

        return (
            f"PDF stored on server ({os.path.basename(filepath)}). "
            "Install optional dependency `pip install pypdf` to extract full PDF text for RAG exam generation."
        )

    return f"Study material stored on server ({os.path.basename(filepath)})."


def call_llm(provider: str, api_key: str, model: str, system_prompt: str, user_prompt: str) -> str:
    """
    Calls Google Gemini or OpenAI REST API directly via stdlib urllib.
    Falls back to environment variables GEMINI_API_KEY / OPENAI_API_KEY if api_key is empty.
    """
    provider = (provider or "").lower()

    if provider == "gemini" or (not provider and os.environ.get("GEMINI_API_KEY")):
        key = api_key or os.environ.get("GEMINI_API_KEY", "")
        if not key:
            raise ValueError("Missing GEMINI_API_KEY")
        model_name = model or "gemini-2.0-flash"
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={key}"
        payload = {
            "contents": [{"role": "user", "parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}],
            "generationConfig": {"temperature": 0.45, "responseMimeType": "application/json"},
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=45) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data["candidates"][0]["content"]["parts"][0]["text"]

    if provider == "openai" or (not provider and os.environ.get("OPENAI_API_KEY")):
        key = api_key or os.environ.get("OPENAI_API_KEY", "")
        if not key:
            raise ValueError("Missing OPENAI_API_KEY")
        model_name = model or "gpt-4o-mini"
        url = "https://api.openai.com/v1/chat/completions"
        payload = {
            "model": model_name,
            "temperature": 0.45,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "response_format": {"type": "json_object"},
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {key}",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=45) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data["choices"][0]["message"]["content"]

    raise ValueError("No external LLM provider configured on backend.")
