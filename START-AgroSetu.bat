@echo off
title AgroSetu AI - START
cd /d "%~dp0"
echo ========================================
echo   AgroSetu AI chal raha hai...
echo   Pehle purani kaali window band kar do.
echo   Fir BACKEND khulega, fir FRONTEND.
echo   Dono kaali window band mat karna.
echo ========================================
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nahi mila. Pehle nodejs.org se Node.js install karo.
  pause
  exit /b 1
)
netstat -ano | findstr ":5000 " | findstr "LISTENING" >nul
if not errorlevel 1 (
  echo Backend port 5000 pehle se chal raha hai.
  echo Purani BACKEND kaali window band karo, fir ye file dobara chalao.
  pause
  exit /b 1
)
netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul
if not errorlevel 1 (
  echo Frontend port 5173 pehle se chal raha hai.
  echo Purani FRONTEND kaali window band karo, fir ye file dobara chalao.
  pause
  exit /b 1
)
rem Setup adhoora ho (folder hai par package toota hai) to bhi install karo.
pushd backend && call npm ls --depth=0 >nul 2>nul
if errorlevel 1 (
  echo Backend setup ho raha hai, rukho...
  call npm install
)
popd
pushd frontend && call npm ls --depth=0 >nul 2>nul
if errorlevel 1 (
  echo Frontend setup ho raha hai, rukho...
  call npm install
)
popd
rem Backend hamesha 5000 par: .env me alag PORT ho to website use dhoondh nahi pati thi.
start "AgroSetu BACKEND - band mat karna" cmd /k "cd /d ""%~dp0backend"" && set PORT=5000 && npm start"
echo Backend ready hone ka wait kar raha hoon...
set /a TRY=0
:WAIT_BACKEND
timeout /t 2 /nobreak >nul
curl.exe -s http://127.0.0.1:5000/api/health | findstr "2026-12-30.5" >nul
if not errorlevel 1 goto BACKEND_READY
set /a TRY+=1
if %TRY% LSS 15 goto WAIT_BACKEND
echo Backend ready nahi hua. BACKEND wali kaali window me error dekho.
pause
exit /b 1
:BACKEND_READY
echo Backend ready hai. Version 2026-12-30.5
start "AgroSetu FRONTEND - band mat karna" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"
echo Website ready hone ka wait kar raha hoon...
set /a TRY=0
:WAIT_FRONTEND
timeout /t 2 /nobreak >nul
curl.exe -s -o nul http://127.0.0.1:5173/
if not errorlevel 1 goto FRONTEND_READY
set /a TRY+=1
if %TRY% LSS 15 goto WAIT_FRONTEND
echo Website ready nahi hui. FRONTEND wali kaali window me error dekho.
pause
exit /b 1
:FRONTEND_READY
start http://127.0.0.1:5173
echo.
echo SAB READY HAI. Browser khul gaya hoga: http://127.0.0.1:5173
echo Login demo: farmer@agrosetu.in / farmer123
echo Dono kaali window khuli rakho.
pause
