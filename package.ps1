<#
.SYNOPSIS
    Creates a clean SentinelKey AI submission ZIP archive on Windows.
.DESCRIPTION
    Packages project source code, configuration templates, tests, and documentation
    while excluding .git, node_modules, secrets (.env*), logs, and temporary build artifacts.
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\package.ps1
#>
[CmdletBinding()]
param(
    [string]$OutputName = "SentinelKey-AI-Submission.zip"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$RootDir = (Get-Location).Path
$OutputPath = Join-Path $RootDir $OutputName
$TempStage = Join-Path ([System.IO.Path]::GetTempPath()) ("sentinelkey-pkg-" + [guid]::NewGuid().ToString("N"))

$ExcludeDirs = @(
    ".git",
    "node_modules",
    "dist",
    "dist-server",
    ".aistudio",
    ".vscode",
    "coverage",
    "logs"
)

$ExcludeFilePatterns = @(
    "^\.env$",
    "^\.env\.(?!example$).+",
    "\.log$",
    "\.zip$",
    "\.pem$",
    "\.key$",
    "serviceAccount.*\.json$",
    "credentials.*\.json$"
)

function Should-ExcludeFile([string]$Name) {
    foreach ($pattern in $ExcludeFilePatterns) {
        if ($Name -match $pattern) {
            return $true
        }
    }
    return $false
}

Write-Host "Staging SentinelKey AI files from $RootDir ..." -ForegroundColor Cyan
New-Item -ItemType Directory -Path $TempStage -Force | Out-Null

try {
    $allFiles = Get-ChildItem -Path $RootDir -Recurse -File -Force
    $copiedCount = 0

    foreach ($file in $allFiles) {
        $relPath = $file.FullName.Substring($RootDir.Length).TrimStart('\', '/')
        $segments = $relPath -split '[\\/]'

        $skipDir = $false
        for ($i = 0; $i -lt ($segments.Length - 1); $i++) {
            if ($ExcludeDirs -contains $segments[$i]) {
                $skipDir = $true
                break
            }
        }
        if ($skipDir) { continue }
        if (Should-ExcludeFile $file.Name) { continue }

        $destPath = Join-Path $TempStage $relPath
        $destDir = Split-Path -Path $destPath -Parent
        if (-not (Test-Path $destDir)) {
            New-Item -ItemType Directory -Path $destDir -Force | Out-Null
        }
        Copy-Item -LiteralPath $file.FullName -Destination $destPath -Force
        $copiedCount++
    }

    if (Test-Path $OutputPath) {
        Remove-Item -LiteralPath $OutputPath -Force
    }

    Compress-Archive -Path (Join-Path $TempStage "*") -DestinationPath $OutputPath -CompressionLevel Optimal

    if (-not (Test-Path $OutputPath)) {
        throw "Archive was not created at $OutputPath"
    }

    $info = Get-Item -LiteralPath $OutputPath
    Write-Host "Created $OutputName ($copiedCount files, $([math]::Round($info.Length / 1KB, 1)) KB)" -ForegroundColor Green
    Write-Host "Reminder: Verify no secrets or .env files are included before submitting." -ForegroundColor Yellow
}
finally {
    if (Test-Path $TempStage) {
        Remove-Item -LiteralPath $TempStage -Recurse -Force -ErrorAction SilentlyContinue
    }
}
