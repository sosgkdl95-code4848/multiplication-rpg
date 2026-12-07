@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   곱셈 마스터 RPG · 천공대전 서버 실행 중...
echo   브라우저 주소: http://127.0.0.1:8765/index.html
echo   종료하려면 이 창을 닫아 주세요.
echo ============================================
start "" "http://127.0.0.1:8765/index.html"
python server.py
if errorlevel 1 (
  echo.
  echo [안내] Python이 설치되어 있지 않아 index.html을 직접 엽니다.
  start "" "%~dp0index.html"
  pause
)
