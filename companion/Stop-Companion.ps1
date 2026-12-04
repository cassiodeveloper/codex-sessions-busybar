$ErrorActionPreference = 'Stop'
$current = Invoke-RestMethod http://127.0.0.1:17943/health -TimeoutSec 3
$target = Get-CimInstance Win32_Process -Filter "ProcessId = $($current.pid)"
$entry = Join-Path $PSScriptRoot 'server.mjs'
if ($target.Name -ne 'node.exe' -or -not $target.CommandLine.Contains($entry)) { throw 'Process does not match this installation' }
Stop-Process -Id $current.pid
Write-Output 'Companion stopped. Hooks fail open; use Back to exit the BUSY Bar app.'
