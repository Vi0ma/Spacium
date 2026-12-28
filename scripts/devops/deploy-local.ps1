[CmdletBinding(DefaultParameterSetName='Deploy')]
param(
  [Parameter(Mandatory, ParameterSetName='Deploy')]
  [ValidatePattern('^[a-f0-9]{40}$')][string]$Release,
  [Parameter(Mandatory, ParameterSetName='Deploy')]
  [ValidatePattern('^sha256:[a-f0-9]{64}$')][string]$ApiDigest,
  [Parameter(Mandatory, ParameterSetName='Deploy')]
  [ValidatePattern('^sha256:[a-f0-9]{64}$')][string]$WebDigest,
  [Parameter(Mandatory, ParameterSetName='Rollback')][switch]$Rollback,
  [Parameter(Mandatory, ParameterSetName='Rollback')][switch]$SchemaCompatible,
  [Parameter(Mandatory, ParameterSetName='Stop')][switch]$Stop
)
$ErrorActionPreference = 'Stop'
$engine = Join-Path $PSScriptRoot 'delivery.py'
$mutex = New-Object System.Threading.Mutex($false, 'Local\SpaciumDevOpsDelivery')
if (-not $mutex.WaitOne(0)) { throw 'Another DevOps operation is running.' }
try {
  if ($Stop) {
    python $engine stop
  } elseif ($Rollback -and $SchemaCompatible) {
    python $engine rollback
  } elseif ($Release -and $ApiDigest -and $WebDigest) {
    python $engine deploy $Release $ApiDigest $WebDigest
  } else {
    throw 'Select a release, stop, or confirm schema compatibility for rollback.'
  }
  if ($LASTEXITCODE -ne 0) { throw 'Deployment operation failed. Check release history before retrying.' }
} finally {
  $mutex.ReleaseMutex()
  $mutex.Dispose()
}
