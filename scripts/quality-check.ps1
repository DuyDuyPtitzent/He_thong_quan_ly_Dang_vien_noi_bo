$ErrorActionPreference = 'Continue'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$previousPlaywrightBrowsersPath = $env:PLAYWRIGHT_BROWSERS_PATH
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $repoRoot 'frontend/node_modules/.cache/ms-playwright'
$checks = @(
  @{ Name = 'Frontend architecture fitness'; Directory = 'frontend'; Command = 'npm'; Arguments = @('run', 'architecture:check') },
  @{ Name = 'Frontend lint'; Directory = 'frontend'; Command = 'npm'; Arguments = @('run', 'lint') },
  @{ Name = 'Frontend typecheck'; Directory = 'frontend'; Command = 'npm'; Arguments = @('run', 'typecheck') },
  @{ Name = 'Frontend unit and integration tests'; Directory = 'frontend'; Command = 'npm'; Arguments = @('test', '--', '--maxWorkers=1') },
  @{ Name = 'Frontend build'; Directory = 'frontend'; Command = 'npm'; Arguments = @('run', 'build') },
  @{ Name = 'Backend architecture fitness'; Directory = 'backend'; Command = 'npm'; Arguments = @('run', 'architecture:check') },
  @{ Name = 'Backend typecheck'; Directory = 'backend'; Command = 'npm'; Arguments = @('run', 'typecheck') },
  @{ Name = 'Backend build'; Directory = 'backend'; Command = 'npm'; Arguments = @('run', 'build') },
  @{ Name = 'Backend Vitest PostgreSQL + Playwright có xác thực'; Directory = '.'; Command = 'pwsh'; Arguments = @('-NoProfile','-File','scripts/test-postgres-disposable.ps1') }
)

$failures = [System.Collections.Generic.List[string]]::new()
foreach ($check in $checks) {
  Write-Host "`n=== $($check.Name) ===" -ForegroundColor Cyan
  Push-Location (Join-Path $repoRoot $check.Directory)
  try {
    $start = [Diagnostics.ProcessStartInfo]::new()
    $start.UseShellExecute = $false
    $start.CreateNoWindow = $true
    $start.WorkingDirectory = (Get-Location).Path
    if ($check.Command -eq 'npm') {
      $start.FileName = (Get-Command node).Source
      $npmCli = Join-Path (Split-Path (Get-Command npm).Source) 'node_modules/npm/bin/npm-cli.js'
      if (!(Test-Path -LiteralPath $npmCli)) { throw 'Không tìm thấy npm CLI bên cạnh npm hiện hành.' }
      $start.ArgumentList.Add($npmCli)
    } else {
      $start.FileName = (Get-Command $check.Command).Source
    }
    foreach ($argument in $check.Arguments) { $start.ArgumentList.Add($argument) }
    $process = [Diagnostics.Process]::Start($start)
    try {
      if (!$process.WaitForExit(1800000)) {
        $process.Kill($true)
        $process.WaitForExit()
        $failures.Add("$($check.Name): vượt giới hạn 30 phút")
      } elseif ($process.ExitCode -ne 0) {
        $failures.Add("$($check.Name): exit code $($process.ExitCode)")
      }
    } finally { $process.Dispose() }
  } catch {
    $failures.Add("$($check.Name): $($_.Exception.Message)")
  } finally {
    Pop-Location
  }
}

if ($failures.Count -gt 0) {
  Write-Host "`nQuality Gate FAILED ($($failures.Count)/$($checks.Count) checks failed):" -ForegroundColor Red
  $failures | ForEach-Object { Write-Host "- $_" -ForegroundColor Red }
  if ($null -eq $previousPlaywrightBrowsersPath) { Remove-Item Env:PLAYWRIGHT_BROWSERS_PATH -ErrorAction SilentlyContinue }
  else { $env:PLAYWRIGHT_BROWSERS_PATH = $previousPlaywrightBrowsersPath }
  exit 1
}

Write-Host "`nQuality Gate PASSED ($($checks.Count) checks)." -ForegroundColor Green
if ($null -eq $previousPlaywrightBrowsersPath) { Remove-Item Env:PLAYWRIGHT_BROWSERS_PATH -ErrorAction SilentlyContinue }
else { $env:PLAYWRIGHT_BROWSERS_PATH = $previousPlaywrightBrowsersPath }
exit 0
