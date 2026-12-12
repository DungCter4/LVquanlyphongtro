<#
.SYNOPSIS
    Script khởi chạy Backend Spring Boot (Hệ thống Quản lý Phòng trọ)
#>

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location $ScriptDir

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " KHỞI CHẠY BACKEND SPRING BOOT (CỔNG 8080)" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Tìm Java (trong PATH hoặc tự dò trong Program Files / JAVA_HOME)
$javaCmd = Get-Command java -ErrorAction SilentlyContinue
if (-not $javaCmd) {
    $possibleJdk = @(
        $env:JAVA_HOME,
        (Get-ChildItem "C:\Program Files\Eclipse Adoptium\jdk-17*" -Directory -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName),
        (Get-ChildItem "C:\Program Files\Java\jdk-17*" -Directory -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName)
    ) | Where-Object { $_ -and (Test-Path (Join-Path $_ "bin\java.exe")) } | Select-Object -First 1

    if ($possibleJdk) {
        $env:JAVA_HOME = $possibleJdk
        $env:PATH = "$(Join-Path $possibleJdk 'bin');$env:PATH"
        $javaCmd = Get-Command java -ErrorAction SilentlyContinue
    }
}

if (-not $javaCmd) {
    Write-Host "[LỖI] Chưa cài đặt Java 17 hoặc Java chưa được thêm vào biến môi trường PATH." -ForegroundColor Red
    exit 1
}

$javaVer = cmd /c "java -version 2>&1" | Select-Object -First 1
Write-Host "[OK] Đã tìm thấy Java: $javaVer" -ForegroundColor Green

# 2. Kiểm tra Maven hệ thống
$mvnCmd = Get-Command mvn -ErrorAction SilentlyContinue
if ($mvnCmd) {
    Write-Host "[OK] Sử dụng Maven hệ thống..." -ForegroundColor Green
    & mvn spring-boot:run
    exit $LASTEXITCODE
}

# 3. Chuẩn bị Maven Wrapper
$wrapperDir = Join-Path $ScriptDir ".mvn\wrapper"
$wrapperJar = Join-Path $wrapperDir "maven-wrapper.jar"

if (-not (Test-Path $wrapperJar)) {
    Write-Host "[INFO] Đang tải Maven Wrapper jar..." -ForegroundColor Yellow
    if (-not (Test-Path $wrapperDir)) {
        New-Item -ItemType Directory -Path $wrapperDir -Force | Out-Null
    }
    $url = "https://repo.maven.apache.org/maven2/org/apache/maven/wrapper/maven-wrapper/3.2.0/maven-wrapper-3.2.0.jar"
    try {
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        Invoke-WebRequest -Uri $url -OutFile $wrapperJar -UseBasicParsing
        Write-Host "[OK] Tải maven-wrapper.jar thành công!" -ForegroundColor Green
    } catch {
        Write-Host "[CẢNH BÁO] Không thể tải wrapper jar trực tiếp: $_" -ForegroundColor Yellow
    }
}

# 4. Chạy với MavenWrapperMain (Class-path)
if (Test-Path $wrapperJar) {
    Write-Host "[OK] Sử dụng Maven Wrapper để khởi chạy Spring Boot..." -ForegroundColor Green
    $mainClass = "org.apache.maven.wrapper.MavenWrapperMain"
    $projectDirProp = "-Dmaven.multiModuleProjectDirectory=$ScriptDir"
    & java -cp $wrapperJar $projectDirProp $mainClass spring-boot:run
    exit $LASTEXITCODE
}

Write-Host "[LỖI] Không thể khởi chạy Maven Wrapper. Vui lòng cài đặt Maven hoặc mở dự án trong VS Code/IntelliJ." -ForegroundColor Red
exit 1
