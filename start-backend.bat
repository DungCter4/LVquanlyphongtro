@echo off
title Quan Ly Phong Tro - Backend Spring Boot
color 0A
echo ========================================================
echo  KHOI CHAY BACKEND SPRING BOOT (PORT 8080)
echo ========================================================
cd /d "%~dp0backend"

echo [1/2] Kiem tra ket noi den XAMPP MySQL...
echo Luu y: Hay chac chan ban da bam "Start" MySQL trong XAMPP!
echo.

echo [2/2] Dang khoi dong Spring Boot Application...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0backend\run-backend.ps1"

pause
