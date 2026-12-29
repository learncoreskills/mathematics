# Keeps the finishing pipeline running: at logon and every 30 minutes (a second copy exits at once), and disables
# the old autopilot loop task. Stop it with scripts/finish/STOP, or Disable-ScheduledTask LearnCoreSkillsFinishLoop.
# Publishing to the live site is off unless the owner registers the task with -Publish.
param([switch]$Publish)
$ErrorActionPreference = "Stop"
$mode = if ($Publish) { "" } else { " --no-push" }
$root = Split-Path (Split-Path $PSScriptRoot)
$log = Join-Path $env:LOCALAPPDATA "lcs-finish.log"
$launcher = Join-Path $PSScriptRoot "loop.cmd"
$action = New-ScheduledTaskAction -Execute "conhost.exe" -Argument "--headless cmd.exe /d /c $launcher$mode" -WorkingDirectory $root
$triggers = @(
    (New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"),
    (New-ScheduledTaskTrigger -Once -At (Get-Date).Date -RepetitionInterval (New-TimeSpan -Minutes 30))
)
$settings = New-ScheduledTaskSettingsSet -WakeToRun -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero)
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName "LearnCoreSkillsFinishLoop" -Action $action -Trigger $triggers -Settings $settings -Principal $principal -Force | Out-Null
Get-ScheduledTask -TaskName "LearnCoreSkillsAutopilotLoop" -ErrorAction SilentlyContinue | Disable-ScheduledTask | Out-Null
Write-Host "Running at logon and every 30 minutes. Log: $log"
