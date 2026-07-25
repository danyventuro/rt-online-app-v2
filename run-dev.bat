@echo off
title RT Online - Dev Server
cd /d "%~dp0"

echo ==================================================
echo   RT Online - Dev Server (port 8081)
echo ==================================================
echo.
echo   Buka di laptop : http://localhost:8081
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
    for /f "tokens=* delims= " %%b in ("%%a") do echo   Buka di HP     : http://%%b:8081
)
echo.
echo   Catatan: HP harus tersambung ke Wi-Fi yang sama
echo   dengan laptop ini. URL "Network" yang benar juga
echo   akan ditampilkan Vite di bawah setelah server siap.
echo ==================================================
echo.

if not exist node_modules (
    echo node_modules belum ada, menjalankan install dulu...
    call npx -y yarn@1.22.22 install
)

npx -y yarn@1.22.22 dev
pause
