param([switch]$BrowserOnly)
$ErrorActionPreference = 'Stop'
function Get-TestPort {
  $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
  $listener.Start()
  try { return $listener.LocalEndpoint.Port } finally { $listener.Stop() }
}
Set-Location (Join-Path $PSScriptRoot '../backend')
$run = [guid]::NewGuid().ToString('N')
$name = "kiem_thu_$run"
$password = [guid]::NewGuid().ToString('N')
$env:POSTGRES_PASSWORD = $password
$id = docker run -d --rm --label "ptit.test.run=$run" --tmpfs /var/lib/postgresql/data -p 127.0.0.1::5432 -e POSTGRES_PASSWORD -e "POSTGRES_USER=$name" -e "POSTGRES_DB=$name" postgres:17-alpine
if ($LASTEXITCODE -ne 0 -or $id -notmatch '^[a-f0-9]{64}$') { throw 'Không tạo được container test.' }
try {
  $binding = docker port $id 5432/tcp
  if ($binding -notmatch '^127\.0\.0\.1:(\d+)$') { throw 'Port mapping không hợp lệ.' }
  $port = $Matches[1]
  for ($i=0; $i -lt 30; $i++) {
    docker exec $id pg_isready -h 127.0.0.1 -U $name -d $name *> $null
    if ($LASTEXITCODE -eq 0) { break }
    Start-Sleep -Seconds 1
  }
  $identity = docker exec $id psql -U $name -d $name -Atc "SELECT current_database() || '/' || current_user"
  if ($LASTEXITCODE -ne 0 -or $identity -ne "$name/$name") { throw 'Sai danh tính PostgreSQL.' }
  $env:KET_NOI_CO_SO_DU_LIEU = "postgresql://${name}:${password}@127.0.0.1:${port}/${name}"
  $env:KIEM_THU_RUN_ID = $run
  $env:MOI_TRUONG = 'KIEM_THU'
  $env:E2E_FRONTEND_PORT = Get-TestPort
  $env:CONG_MAY_CHU = Get-TestPort
  $env:BACKEND_PROXY_TARGET = "http://127.0.0.1:$env:CONG_MAY_CHU"
  $env:URL_GIAO_DIEN_DUOC_PHEP = "http://127.0.0.1:$env:E2E_FRONTEND_PORT"
  $env:KHO_TEP_RIENG = Join-Path ([IO.Path]::GetTempPath()) $name
  $env:HOC_TAP_NGHI_QUYET_HMAC_KEY_HIEN_TAI = 'test'
  $env:HOC_TAP_NGHI_QUYET_HMAC_KEYS = 'test:' + (node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64url'))")
  npm run prisma:migrate:deploy
  if ($LASTEXITCODE -ne 0) { throw 'Migration disposable thất bại.' }
  $env:CHAY_KIEM_THU_POSTGRES = '1'
  $env:CHAY_KIEM_THU_NAM_HOC_HTTP = '1'
  if (!$BrowserOnly) {
    npm test -- --maxWorkers=1
    $backendFailed = $LASTEXITCODE -ne 0
  }
  $env:E2E_LOGIN = "test-$run"
  $env:E2E_PASSWORD = [guid]::NewGuid().ToString('N')
  node --import tsx test/seed-browser-account.ts
  if ($LASTEXITCODE -ne 0) { throw 'Không tạo được fixture E2E.' }
  $api = Start-Process node -ArgumentList '--import','tsx','src/main.ts' -WindowStyle Hidden -PassThru
  try {
    $ready = $false
    for ($i=0; $i -lt 60; $i++) {
      if ($api.HasExited) { throw 'Backend test đã thoát.' }
      try { $ready = (Invoke-WebRequest "$env:BACKEND_PROXY_TARGET/api/v1/suc-khoe" -TimeoutSec 2).StatusCode -eq 200 } catch {}
      if ($ready) { break }
      Start-Sleep -Seconds 1
    }
    if (!$ready) { throw 'Backend test chưa sẵn sàng.' }
    Set-Location ../frontend
    $env:PLAYWRIGHT_BROWSERS_PATH = Join-Path (Get-Location) 'node_modules/.cache/ms-playwright'
    $browser = Start-Process node -ArgumentList 'node_modules/@playwright/test/cli.js','test','--workers=1' -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $env:TEMP "$name-browser.out") -RedirectStandardError (Join-Path $env:TEMP "$name-browser.err")
    if (!$browser.WaitForExit(240000)) { $browser.Kill($true); throw 'Playwright vượt thời hạn 240 giây.' }
    Get-Content (Join-Path $env:TEMP "$name-browser.out")
    if ($browser.ExitCode -ne 0 -or $backendFailed) { throw 'Suite disposable thất bại.' }
  } finally { if (!$api.HasExited) { $api.Kill($true); $api.WaitForExit() } }
} finally {
  docker stop $id | Out-Null
}
