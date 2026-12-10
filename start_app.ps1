# AgriAssist-XAI One-Click PowerShell Start Script
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location $RootDir

Write-Host "============================================================" -ForegroundColor Green
Write-Host " STARTING AGRIASSIST-XAI PRODUCTION SERVER " -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green

python run_app.py
