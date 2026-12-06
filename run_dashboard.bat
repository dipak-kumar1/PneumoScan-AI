@echo off
title PneumoScan AI - Diagnostic Dashboard
echo ==========================================================
echo   PneumoScan AI - Chest X-Ray Diagnostic System
echo ==========================================================
echo Starting server and launching browser...
start http://127.0.0.1:8000
.\.venv\Scripts\python.exe server.py
pause
