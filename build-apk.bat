@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title LandmarkNav - Android APK Local Builder
color 0B

echo ===============================================================================
echo                LANDMARKNAV - LOCAL ANDROID APK BUILDER
echo ===============================================================================
echo.
echo [1/3] Checking native Android project workspace...

if not exist "apps\mobile\android\gradlew.bat" (
    echo Generating native Android project via Expo prebuild...
    cd apps\mobile
    call npx expo prebuild --platform android --no-install
    cd /d "%~dp0"
)

echo [2/3] Compiling Android APK with Gradle (assembleDebug)...
echo Please wait, this compiles your native Java/Kotlin code and Hermes bundle...
echo.

cd apps\mobile\android
call gradlew.bat assembleDebug

if errorlevel 1 (
    echo.
    echo ===============================================================================
    echo [ERROR] Gradle build failed!
    echo Ensure you have an active internet connection so Gradle can download dependencies.
    echo ===============================================================================
    cd /d "%~dp0"
    pause
    exit /b 1
)

cd /d "%~dp0"

echo.
echo [3/3] Locating compiled APK...
set APK_SOURCE=apps\mobile\android\app\build\outputs\apk\debug\app-debug.apk
set APK_DEST=LandmarkNav.apk

if exist "%APK_SOURCE%" (
    copy /y "%APK_SOURCE%" "%APK_DEST%" >nul
    echo.
    echo ===============================================================================
    echo                     [SUCCESS] ANDROID APK COMPILED!
    echo ===============================================================================
    echo.
    echo  Your ready-to-install APK has been created at:
    echo    %CD%\LandmarkNav.apk
    echo.
    echo  HOW TO INSTALL ON YOUR PHONE:
    echo    1. Send LandmarkNav.apk to your phone (via USB cable, WhatsApp, or Google Drive).
    echo    2. On your phone, tap on LandmarkNav.apk.
    echo    3. Tap "Install" (Allow unknown apps if prompted).
    echo    4. Open LandmarkNav from your phone's home screen!
    echo.
    echo ===============================================================================
) else (
    echo [WARNING] APK was compiled but could not find: %APK_SOURCE%
)

echo.
pause
