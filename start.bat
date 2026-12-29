@echo off
cd /d "%~dp0"
echo Starting ExamForge AI on http://localhost:8000 ...
python backend\server.py
pause
