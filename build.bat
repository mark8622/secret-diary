@echo off
echo ===================================================
echo   [Local AI Diary] Windows Build and Packaging
echo ===================================================
echo.

echo 1. Installing dependencies...
call npm install
if %ERRORLEVEL% neq 0 (
    echo.
    echo [Error] Dependency installation failed.
    goto error
)
echo.

echo 2. Building application...
call npm run build
if %ERRORLEVEL% neq 0 (
    echo.
    echo [Error] Application build failed.
    goto error
)
echo.

echo 3. Packaging installer...
call npm run dist
if %ERRORLEVEL% neq 0 (
    echo.
    echo [Error] Packaging failed.
    goto error
)
echo.

echo ===================================================
echo   Build completed successfully!
echo   Check the dist-release folder for setup installer.
echo ===================================================
goto end

:error
echo Packaging encountered a fatal error.

:end
pause
