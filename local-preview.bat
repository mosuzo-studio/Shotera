@echo off
chcp 65001 >nul
title Shotera website - local preview
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm not found in PATH. Install Node.js 22.12 or later.
  pause
  exit /b 1
)

if not exist "node_modules\.bin\astro.cmd" (
  call npm ci
  if errorlevel 1 (
    echo [ERROR] npm ci failed.
    pause
    exit /b 1
  )
)

echo English: open the Local URL printed by Astro.
echo Simplified Chinese: append zh-cn/ to that URL.
echo Press Ctrl+C to stop.
call npm run dev -- --host 127.0.0.1 --open
if errorlevel 1 pause
