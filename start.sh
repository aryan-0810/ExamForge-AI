#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
echo "Starting ExamForge AI on http://localhost:8000 ..."
python3 backend/server.py
