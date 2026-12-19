@echo off
cd /d "%~dp0"
set "OPENAI_API_KEY="
set "ECHO_OPENAI_MODEL="
node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)" >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 22 or later, then try again.
  pause
  exit /b 1
)
node ai/launch.mjs
if errorlevel 1 pause
