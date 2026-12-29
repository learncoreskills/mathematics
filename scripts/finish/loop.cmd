@echo off
rem What the scheduled task runs (see schedule.ps1); extra arguments go to run.mjs.
cd /d "%~dp0..\.."
node scripts\finish\run.mjs %* >> "%LOCALAPPDATA%\lcs-finish.log" 2>&1
