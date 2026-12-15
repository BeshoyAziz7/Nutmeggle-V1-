param()

$ErrorActionPreference = 'Stop'

function Resolve-NodeExe {
  $candidates = [System.Collections.Generic.List[string]]::new()

  if ($env:NODE_EXE) {
    $candidates.Add($env:NODE_EXE)
  }

  $onPath = Get-Command node.exe -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($onPath -and $onPath.Source) {
    $candidates.Add($onPath.Source)
  }

  $programFiles = [Environment]::GetFolderPath('ProgramFiles')
  if ($programFiles) {
    $candidates.Add((Join-Path $programFiles 'nodejs\node.exe'))
  }

  $programFilesX86 = [Environment]::GetEnvironmentVariable('ProgramFiles(x86)')
  if ($programFilesX86) {
    $candidates.Add((Join-Path $programFilesX86 'nodejs\node.exe'))
  }

  $localAppData = [Environment]::GetFolderPath('LocalApplicationData')
  if ($localAppData) {
    $candidates.Add((Join-Path $localAppData 'Programs\nodejs\node.exe'))
  }

  foreach ($candidate in $candidates) {
    if ($candidate -and (Test-Path -LiteralPath $candidate -PathType Leaf)) {
      return (Resolve-Path -LiteralPath $candidate).Path
    }
  }

  throw 'Could not find node.exe. Install Node 23.6+ or set NODE_EXE to its absolute path.'
}

function Assert-NodeVersion {
  param([Parameter(Mandatory = $true)][string]$NodeExe)

  $raw = & $NodeExe --version
  if ($LASTEXITCODE -ne 0) {
    throw "Could not run '$NodeExe --version' (exit code $LASTEXITCODE)."
  }

  $text = ($raw | Out-String).Trim()
  $match = [regex]::Match($text, '^v?(\d+)\.(\d+)\.(\d+)')
  if (-not $match.Success) {
    throw "Could not parse the Node version '$text'."
  }

  $version = [version]::new(
    [int]$match.Groups[1].Value,
    [int]$match.Groups[2].Value,
    [int]$match.Groups[3].Value
  )
  $minimum = [version]'23.6.0'
  if ($version -lt $minimum) {
    throw "Node $text is too old; scripts/import-fixtures.mts requires Node 23.6+."
  }

  return $version
}

$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $repoRoot

$logDir = Join-Path $repoRoot 'logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$logPath = Join-Path $logDir ("import-fixtures-{0:yyyy-MM-dd}.log" -f (Get-Date))

$exitCode = 0
$transcriptStarted = $false

try {
  try {
    Start-Transcript -Path $logPath -Append | Out-Null
    $transcriptStarted = $true
  } catch {
    Write-Warning "Could not start the transcript: $($_.Exception.Message)"
  }

  Write-Host "Import started $(Get-Date -Format o) in $repoRoot"

  $nodeExe = Resolve-NodeExe
  $nodeVersion = Assert-NodeVersion -NodeExe $nodeExe
  Write-Host "Using Node $nodeVersion at $nodeExe"

  $previousPreference = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $importOutput = & $nodeExe (Join-Path $repoRoot 'scripts\import-fixtures.mts') 2>&1
    $importExitCode = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousPreference
  }

  if ($importOutput) {
    foreach ($line in $importOutput) {
      Write-Host (($line | Out-String).TrimEnd())
    }
  }
  if ($importExitCode -ne 0) {
    throw "The importer exited with code $importExitCode."
  }

  Write-Host "Import finished $(Get-Date -Format o)"
} catch {
  $exitCode = 1
  Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
} finally {
  if ($transcriptStarted) {
    try {
      Stop-Transcript | Out-Null
    } catch {
      Write-Warning "Could not stop the transcript: $($_.Exception.Message)"
    }
  }
}

exit $exitCode
