<#
.SYNOPSIS
    PowerShell wrapper for Maven Wrapper (mvnw)
#>
param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$Arguments
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location $ScriptDir

# 1. Nếu có maven cài trên máy
$globalMvn = Get-Command mvn -ErrorAction SilentlyContinue
if ($globalMvn) {
    & mvn $Arguments
    exit $LASTEXITCODE
}

# 2. Kiểm tra wrapper jar
$wrapperDir = Join-Path $ScriptDir ".mvn\wrapper"
$wrapperJar = Join-Path $wrapperDir "maven-wrapper.jar"

if (-not (Test-Path $wrapperJar)) {
    Write-Host "[INFO] maven-wrapper.jar chua ton tai, dang tai ve..." -ForegroundColor Yellow
    if (-not (Test-Path $wrapperDir)) {
        New-Item -ItemType Directory -Path $wrapperDir -Force | Out-Null
    }
    $url = "https://repo.maven.apache.org/maven2/org/apache/maven/wrapper/maven-wrapper/3.2.0/maven-wrapper-3.2.0.jar"
    try {
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        Invoke-WebRequest -Uri $url -OutFile $wrapperJar -UseBasicParsing
        Write-Host "[OK] Da tai maven-wrapper.jar thanh cong!" -ForegroundColor Green
    } catch {
        Write-Host "[CANH BAO] Khong the tai wrapper jar: $_" -ForegroundColor Yellow
    }
}

# 3. Chạy wrapper qua class org.apache.maven.wrapper.MavenWrapperMain
if (Test-Path $wrapperJar) {
    $mainClass = "org.apache.maven.wrapper.MavenWrapperMain"
    $projectDirProp = "-Dmaven.multiModuleProjectDirectory=$ScriptDir"
    
    if ($Arguments) {
        & java -cp $wrapperJar $projectDirProp $mainClass @Arguments
    } else {
        & java -cp $wrapperJar $projectDirProp $mainClass spring-boot:run
    }
    exit $LASTEXITCODE
}

# 4. Fallback: chạy run-backend.ps1
& "$ScriptDir\run-backend.ps1"
