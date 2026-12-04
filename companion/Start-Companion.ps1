param([string]$LogDirectory = (Join-Path $env:LOCALAPPDATA 'CodexStatus/logs'))
$ErrorActionPreference = 'Stop'
try {
  $current = Invoke-RestMethod http://127.0.0.1:17943/health -TimeoutSec 2
  if ($current.service -eq 'codexstatus') { Write-Output "Already running. PID: $($current.pid)"; exit 0 }
} catch { }
New-Item -ItemType Directory -Path $LogDirectory -Force | Out-Null
$entry = Join-Path $PSScriptRoot 'server.mjs'
$child = Start-Process -FilePath (Get-Command node).Source -ArgumentList @('"' + $entry + '"') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $LogDirectory 'companion.log') -RedirectStandardError (Join-Path $LogDirectory 'error.log') -PassThru
Write-Output "Codex Sessions companion started. PID: $($child.Id)"
