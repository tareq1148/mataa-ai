@echo off
cd /d "%~dp0backend"
start "" http://127.0.0.1:8046/
"..\.venv\Scripts\python.exe" -m uvicorn studio:api --host 127.0.0.1 --port 8046 --no-access-log
pause
