@echo off
title AgroSetu AI - START
cd /d "%~dp0"
echo ========================================
echo   AgroSetu AI chal raha hai...
echo   Pehle BACKEND khulega, fir FRONTEND.
echo   Dono kaali window band mat karna.
echo ========================================
if not exist "backend\node_modules" (
  echo Backend pehli baar setup ho raha hai, rukho...
  pushd backend && call npm install && popd
)
if not exist "frontend\node_modules" (
  echo Frontend pehli baar setup ho raha hai, rukho...
  pushd frontend && call npm install && popd
)
start "AgroSetu BACKEND - band mat karna" cmd /k "cd /d %~dp0backend && npm start"
timeout /t 3 /nobreak >nul
start "AgroSetu FRONTEND - band mat karna" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 4 /nobreak >nul
start http://127.0.0.1:5173
echo.
echo Browser khul gaya hoga: http://127.0.0.1:5173
echo Login demo: farmer@agrosetu.in / farmer123
echo Backend window me Version wali line dekho.
pause
