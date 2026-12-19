@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo 没有找到 Node.js，将直接打开 index.html。
  echo 如果需要局域网或手机访问，请安装 Node.js 后重试。
  start "" "index.html"
  exit /b
)
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Milliseconds 800; Start-Process 'http://127.0.0.1:8090/'"
node serve.mjs 8090
