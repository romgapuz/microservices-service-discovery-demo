@echo off
echo Downloading product images...
cd /d "%~dp0"
python download-images.py
echo Done!
pause