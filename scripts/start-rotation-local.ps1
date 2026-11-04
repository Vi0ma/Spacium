$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $root
$settings=ConvertFrom-StringData(Get-Content .env -Raw)
$env:DB_URL="jdbc:postgresql://127.0.0.1:$($settings.POSTGRES_PORT)/$($settings.POSTGRES_DB)"
$env:DB_USER='spacium_runtime'
$env:DB_PASSWORD=$settings.RUNTIME_DB_PASSWORD
$env:MIGRATION_DB_USER='spacium_migrator'
$env:MIGRATION_DB_PASSWORD=$settings.MIGRATION_DB_PASSWORD
$env:FURNITURE_STORAGE_PATH=(Join-Path $root '.local/assets/furniture')
$listener=Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if($listener){
 $serverProcess=Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
 if($serverProcess.Name -ne 'java.exe' -or $serverProcess.CommandLine -notmatch 'spacium-0.1.0-SNAPSHOT.jar'){throw 'Port 8080 is occupied by another service'}
 Stop-Process -Id $serverProcess.ProcessId
}
$server=Start-Process -FilePath 'C:/Program Files/jdk-21.0.10/bin/java.exe' -ArgumentList '-jar','backend/target/spacium-0.1.0-SNAPSHOT.jar' -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput .local/rotation/backend.log -RedirectStandardError .local/rotation/backend-error.log
$server.Id|Set-Content .local/rotation/backend.pid
$frontend=Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if(!$frontend){Start-Process -FilePath 'cmd.exe' -ArgumentList '/c','npm.cmd run dev' -WorkingDirectory (Join-Path $root 'frontend') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root '.local/rotation/frontend.log') -RedirectStandardError (Join-Path $root '.local/rotation/frontend-error.log')}
Write-Output "SPACIUM backend process: $($server.Id)"
for($attempt=0;$attempt -lt 60;$attempt++){
 try{$response=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8080/api/auth/csrf' -TimeoutSec 2;if($response.StatusCode -eq 200){Write-Output 'SPACIUM is ready at http://127.0.0.1:5173';return}}catch{}
 Start-Sleep -Milliseconds 500
}
throw 'SPACIUM did not become ready; inspect .local/rotation/backend.log'
