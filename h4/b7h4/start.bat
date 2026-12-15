@echo off
title Mat vu Han ngu 3D (Port 4178)
start "" "http://localhost:4178/"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port 4178
