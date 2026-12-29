#!/usr/bin/env python3
"""
ExamForge AI — Local Full-Stack Server (Pure Python stdlib)
Serves HTML/CSS/JS frontend, persists database to data/db.json,
handles real file uploads to data/uploads/, and proxies LLM API requests.

Usage:
    python3 backend/server.py
Then open http://localhost:8000
"""

import email.parser
import email.policy
import json
import os
import re
import sys
import uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
UPLOADS_DIR = DATA_DIR / "uploads"
DB_FILE = DATA_DIR / "db.json"

sys.path.insert(0, str(Path(__file__).resolve().parent))
import agents  # noqa: E402

DATA_DIR.mkdir(parents=True, exist_ok=True)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


def sanitize_filename(name: str) -> str:
    base = os.path.basename(name or "upload.txt")
    return re.sub(r"[^A-Za-z0-9._-]", "_", base)[:120]


def parse_multipart(content_type: str, body: bytes):
    header = f"Content-Type: {content_type}\r\nMIME-Version: 1.0\r\n\r\n".encode("utf-8")
    msg = email.parser.BytesParser(policy=email.policy.default).parsebytes(header + body)
    fields = {}
    files = {}
    if msg.is_multipart():
        for part in msg.iter_parts():
            name = part.get_param("name", header="content-disposition")
            filename = part.get_filename()
            payload = part.get_payload(decode=True) or b""
            if filename:
                files[name or "file"] = (filename, payload)
            elif name:
                fields[name] = payload.decode("utf-8", errors="ignore")
    return fields, files


class ExamForgeHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def _send_json(self, payload, status=200):
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _read_body(self) -> bytes:
        length = int(self.headers.get("Content-Length", "0"))
        return self.rfile.read(length) if length > 0 else b""

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/health":
            return self._send_json({
                "ok": True,
                "backend": "python-stdlib",
                "envKeys": {
                    "gemini": bool(os.environ.get("GEMINI_API_KEY")),
                    "openai": bool(os.environ.get("OPENAI_API_KEY")),
                },
            })

        if path == "/api/state":
            if DB_FILE.exists():
                try:
                    data = json.loads(DB_FILE.read_text(encoding="utf-8"))
                    return self._send_json(data)
                except Exception:
                    return self._send_json({})
            return self._send_json({})

        # Block direct browsing of backend/ and data/db.json
        if path.startswith("/backend/") or path == "/data/db.json":
            return self._send_json({"error": "Forbidden"}, status=403)

        if path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return

        if path == "/":
            self.path = "/index.html"
        return super().do_GET()

    def do_PUT(self):
        path = urlparse(self.path).path
        if path == "/api/state":
            return self._save_state()
        return self._send_json({"error": "Not found"}, status=404)

    def _save_state(self):
        try:
            body = self._read_body()
            data = json.loads(body.decode("utf-8"))
            DB_FILE.write_text(json.dumps(data, indent=2), encoding="utf-8")
            return self._send_json({"ok": True})
        except Exception as exc:
            return self._send_json({"error": str(exc)}, status=400)

    def do_POST(self):
        path = urlparse(self.path).path

        if path == "/api/state":
            return self._save_state()

        if path == "/api/materials/upload":
            try:
                ctype = self.headers.get("Content-Type", "")
                body = self._read_body()
                _, files = parse_multipart(ctype, body)
                if "file" not in files:
                    return self._send_json({"error": "No file field found"}, status=400)
                orig_name, content = files["file"]
                safe_name = f"{uuid.uuid4().hex[:8]}_{sanitize_filename(orig_name)}"
                dest = UPLOADS_DIR / safe_name
                dest.write_bytes(content)
                ext = Path(orig_name).suffix
                extracted = agents.extract_text_from_file(str(dest), ext)
                return self._send_json({
                    "ok": True,
                    "storedName": safe_name,
                    "extractedText": extracted,
                    "size": len(content),
                })
            except Exception as exc:
                return self._send_json({"error": str(exc)}, status=500)

        if path == "/api/ai/generate":
            try:
                data = json.loads(self._read_body().decode("utf-8"))
                text = agents.call_llm(
                    provider=data.get("provider", ""),
                    api_key=data.get("apiKey", ""),
                    model=data.get("model", ""),
                    system_prompt=data.get("systemPrompt", ""),
                    user_prompt=data.get("userPrompt", ""),
                )
                return self._send_json({"text": text})
            except Exception as exc:
                return self._send_json({"error": str(exc)}, status=400)

        return self._send_json({"error": "Not found"}, status=404)

    def log_message(self, format, *args):
        sys.stderr.write(f"[ExamForge] {format % args}\n")


def main():
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer(("127.0.0.1", port), ExamForgeHandler)
    print(f"\n  ExamForge AI running at http://localhost:{port}")
    print(f"  Data stored in: {DB_FILE}")
    print(f"  Uploads saved in: {UPLOADS_DIR}")
    print("  Press Ctrl+C to stop.\n")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down ExamForge AI server.")
        server.server_close()


if __name__ == "__main__":
    main()
