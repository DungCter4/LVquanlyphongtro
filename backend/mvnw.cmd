@REM ----------------------------------------------------------------------------
@REM Maven Wrapper for Windows (quanlyphongtro)
@REM ----------------------------------------------------------------------------

@IF "%DEBUG%" == "" @ECHO OFF
@SETLOCAL

SET ERROR_CODE=0

IF "%OS%"=="Windows_NT" @SETLOCAL

SET "MAVEN_PROJECTBASEDIR=%~dp0"
IF "%MAVEN_PROJECTBASEDIR:~-1%"=="\" SET "MAVEN_PROJECTBASEDIR=%MAVEN_PROJECTBASEDIR:~0,-1%"

SET "WRAPPER_JAR=%MAVEN_PROJECTBASEDIR%\.mvn\wrapper\maven-wrapper.jar"
SET "WRAPPER_PROPERTIES=%MAVEN_PROJECTBASEDIR%\.mvn\wrapper\maven-wrapper.properties"
SET "WRAPPER_LAUNCHER=org.apache.maven.wrapper.MavenWrapperMain"

@REM 1. Check if global mvn is installed
WHERE mvn >nul 2>nul
IF %ERRORLEVEL% EQU 0 (
    mvn %*
    GOTO end
)

@REM 2. Check if wrapper jar exists
IF NOT EXIST "%WRAPPER_JAR%" (
    ECHO [INFO] maven-wrapper.jar not found, downloading...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; $url = 'https://repo.maven.apache.org/maven2/org/apache/maven/wrapper/maven-wrapper/3.2.0/maven-wrapper-3.2.0.jar'; Invoke-WebRequest -Uri $url -OutFile '%WRAPPER_JAR%' -UseBasicParsing"
)

@REM 3. If wrapper jar exists, execute via classpath (NOT -jar)
IF EXIST "%WRAPPER_JAR%" (
    java -cp "%WRAPPER_JAR%" "-Dmaven.multiModuleProjectDirectory=%MAVEN_PROJECTBASEDIR%" %WRAPPER_LAUNCHER% %*
    GOTO end
)

@REM 4. Fallback: run powershell script
powershell -NoProfile -ExecutionPolicy Bypass -File "%MAVEN_PROJECTBASEDIR%\run-backend.ps1"

:end
@IF "%OS%"=="Windows_NT" @ENDLOCAL
@EXIT /B %ERROR_CODE%
