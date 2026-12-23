@echo off
chcp 65001 >nul
set "CASHNO_LAUNCHER=%~f0"
title CASH-NO Server Update Launcher
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $p=$env:CASHNO_LAUNCHER; if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { Start-Process -FilePath $env:ComSpec -ArgumentList ('/d /c '+[char]34+[char]34+$p+[char]34+[char]34) -Verb RunAs; exit 10 }; try { $parts=(Get-Content -LiteralPath $p -Raw -Encoding UTF8) -split '(?m)^:__PS__\s*$',2; if($parts.Count -ne 2){throw 'Launcher payload is missing'}; & ([ScriptBlock]::Create($parts[1])) -LauncherPath $p; exit 0 } catch { Write-Host $_.Exception.Message -ForegroundColor Red; Write-Host $_.InvocationInfo.PositionMessage -ForegroundColor DarkRed; Write-Host $_.ScriptStackTrace -ForegroundColor DarkRed; exit 1 }"
if "%ERRORLEVEL%"=="10" exit /b 0
if errorlevel 1 echo Update failed. Read the message above.
pause
exit /b
:__PS__

param(
    [string]$LauncherPath = "",
    [string]$RepoPath = "",
    [string]$TomcatPath = '',
    [string]$WorkRoot = (Join-Path $env:LOCALAPPDATA 'CASH-NO'),
    [switch]$BuildOnly
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
$OutputEncoding = [Console]::OutputEncoding
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
try { $Host.PrivateData.ProgressForegroundColor = 'Red'; $Host.PrivateData.ProgressBackgroundColor = 'Black' } catch { }
function Show-LauncherProgress([int]$Percent, [string]$Message) {
    $filled = [math]::Floor($Percent / 5)
    $empty = 20 - $filled
    Write-Host ('[' + ('#' * $filled) + ('-' * $empty) + "] $Percent% $Message") -ForegroundColor Red

}
Show-LauncherProgress 0 '서버 업데이트 준비'

function Get-ContentHash([string]$Path, [string]$Algorithm = 'SHA256') {
    $hasher = [Security.Cryptography.HashAlgorithm]::Create($Algorithm)
    $stream = [IO.File]::OpenRead($Path)
    try { return ([BitConverter]::ToString($hasher.ComputeHash($stream))).Replace('-', '') }
    finally { $stream.Dispose(); $hasher.Dispose() }
}
function Assert-Exit([string]$Action) {
    if ($LASTEXITCODE -ne 0) { throw "$Action failed (exit $LASTEXITCODE)." }
}

function Test-CasinoRepo([string]$Path) {
    if ([string]::IsNullOrWhiteSpace($Path)) { return $false }
    return (Test-Path -LiteralPath (Join-Path $Path 'backend/pom.xml')) -and
           (Test-Path -LiteralPath (Join-Path $Path 'frontend/package.json'))
}
Show-LauncherProgress 1 '로컬 프로젝트 폴더 찾는 중'
if (!$RepoPath) {
    $saved = Join-Path $WorkRoot 'server-repo.txt'
    $remembered = if (Test-Path -LiteralPath $saved -PathType Leaf) { [IO.File]::ReadAllText($saved).Trim() } else { '' }
    $candidates = @($remembered, (Get-Location).Path, $(if ($LauncherPath) { Split-Path -Parent $LauncherPath } else { '' }), 'C:\GitHub\Apple_Test_381\2nd_Project-Casino-', (Join-Path $env:USERPROFILE 'Desktop\2nd_Project(Casino)'))
    $RepoPath = $candidates | Where-Object { Test-CasinoRepo $_ } | Select-Object -First 1
    if (!$RepoPath) {
        $roots = @('C:\GitHub', (Join-Path $env:USERPROFILE 'Desktop'), (Join-Path $env:USERPROFILE 'Documents\GitHub'))
        foreach ($scan in $roots) {
            if (!(Test-Path -LiteralPath $scan -PathType Container)) { continue }
            $RepoPath = Get-ChildItem -LiteralPath $scan -Directory -Recurse -Depth 2 -ErrorAction SilentlyContinue |
                Where-Object { $_.Name -match 'Casino|CASH-NO' -and (Test-CasinoRepo $_.FullName) } |
                Select-Object -ExpandProperty FullName -First 1
            if ($RepoPath) { break }
        }
    }
    if (!$RepoPath) {
        Write-Host 'GitHub Desktop에서 Repository > Show in Explorer를 눌러 프로젝트 폴더를 확인하세요.' -ForegroundColor Yellow
        $entered = Read-Host 'Casino 프로젝트 폴더 전체 경로'
        if ([string]::IsNullOrWhiteSpace($entered)) { throw '프로젝트 경로를 입력해야 합니다.' }
        $RepoPath = $entered.Trim().Trim('"')
    }
}
if (!(Test-CasinoRepo $RepoPath) -and ![string]::IsNullOrWhiteSpace($RepoPath) -and (Test-Path -LiteralPath $RepoPath -PathType Container)) {
    $selectedPath = $RepoPath
    $directory = Get-Item -LiteralPath $selectedPath
    # Accept either a parent folder containing the repository or a subfolder inside it.
    for ($level = 0; $directory -and $level -lt 4; $level++) {
        if (Test-CasinoRepo $directory.FullName) { $RepoPath = $directory.FullName; break }
        $directory = $directory.Parent
    }
    if (!(Test-CasinoRepo $RepoPath)) {
        $nested = @(Get-ChildItem -LiteralPath $selectedPath -Directory -Recurse -Depth 3 -ErrorAction SilentlyContinue |
            Where-Object { Test-CasinoRepo $_.FullName } | Select-Object -ExpandProperty FullName -Unique)
        if ($nested.Count -eq 1) { $RepoPath = $nested[0] }
        elseif ($nested.Count -gt 1) {
            Write-Host '여러 Casino 프로젝트 폴더가 발견되었습니다. 다음 중 서버에서 사용하는 경로를 입력하세요.' -ForegroundColor Yellow
            $nested | ForEach-Object { Write-Host $_ }
            $entered = Read-Host 'Casino 프로젝트 폴더 전체 경로'
            if ([string]::IsNullOrWhiteSpace($entered)) { throw '프로젝트 경로를 입력해야 합니다.' }
            $RepoPath = $entered.Trim().Trim('"')
        }
    }
}
if (!(Test-CasinoRepo $RepoPath)) { throw '입력한 폴더와 그 내부에 Casino 프로젝트 폴더가 없습니다. GitHub Desktop에서 Repository > Show in Explorer로 실제 저장소 경로를 확인하세요.' }
$root = (Resolve-Path -LiteralPath $RepoPath).Path
Show-LauncherProgress 2 '로컬 프로젝트 폴더 확인 완료'
Write-Host "Project: $root"
Show-LauncherProgress 5 '저장된 로컬 소스 읽기 완료'
New-Item -ItemType Directory -Force -Path $WorkRoot | Out-Null
if (!$BuildOnly) {
    $vite = Get-Content -Raw -LiteralPath (Join-Path $root 'frontend/vite.config.js')
    $scene = Get-Content -Raw -LiteralPath (Join-Path $root 'frontend/src/components/CasinoScene.vue')
    # Read the project folder's existing realtime port instead of changing its source or .env.
    $direct = [regex]::Match($scene, 'window\.location\.hostname\}:(\d+)')
    $proxy = [regex]::Match($vite, '(?im)\b(?:socketTarget|realtimeTarget)\s*=\s*[^\r\n]*?https?://(?:127\.0\.0\.1|localhost):(\d+)')
    if (!$proxy.Success -and $vite -match "'/socket\.io'") {
        $proxy = [regex]::Match($vite, '(?is)''/socket\.io''\s*:\s*\{[^}]*?target\s*:\s*[''"]https?://(?:127\.0\.0\.1|localhost):(\d+)')
    }
    $RealtimePort = if ($direct.Success) { [int]$direct.Groups[1].Value } elseif ($proxy.Success) { [int]$proxy.Groups[1].Value } else { 3001 }
    $SocketProxyEnabled = $vite -match "'/socket\.io'"
    if ($RealtimePort -in @(8081,5173)) { throw "프로젝트의 실시간 서버 포트 $RealtimePort 가 다른 서비스와 충돌합니다." }
    if ($direct.Success -and $proxy.Success -and [int]$proxy.Groups[1].Value -ne $RealtimePort -and $vite -notmatch 'CASH_NO_REALTIME_TARGET') { throw '프로젝트의 WebSocket 주소와 Vite 프록시 포트가 일치하지 않습니다.' }
    if (!$direct.Success -and !$SocketProxyEnabled) { throw '프로젝트의 실시간 서버 주소를 확인할 수 없습니다.' }
    Write-Host "Detected realtime port: $RealtimePort"
    [IO.File]::WriteAllText((Join-Path $WorkRoot 'server-repo.txt'), $root)
    if (!(Get-Command npm.cmd -ErrorAction SilentlyContinue) -or !(Get-Command node.exe -ErrorAction SilentlyContinue)) { throw 'Node.js and npm must be installed.' }
}
if (!$TomcatPath) {
    $launcher = Join-Path $root 'start-casino.bat'
    if (Test-Path -LiteralPath $launcher) {
        $match = [regex]::Match((Get-Content -Raw -LiteralPath $launcher), '(?im)^set\s+"TOMCAT_DIR=([^"\r\n]+)"')
        if ($match.Success) { $TomcatPath = $match.Groups[1].Value }
    }
}
if (!$TomcatPath -or !(Test-Path -LiteralPath (Join-Path $TomcatPath 'bin/catalina.bat'))) {
    $candidates = @(Get-ChildItem -LiteralPath 'C:\Program Files\Apache Software Foundation' -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'bin/catalina.bat') })
    if ($candidates.Count -ne 1) { throw 'Tomcat path not found uniquely. Run with -TomcatPath "C:\...\Tomcat 9.0".' }
    $TomcatPath = $candidates[0].FullName
}
$TomcatPath = (Resolve-Path -LiteralPath $TomcatPath).Path
$TomcatBase = if ($env:CATALINA_BASE) { (Resolve-Path -LiteralPath $env:CATALINA_BASE).Path } else { $TomcatPath }
$webapps = (Resolve-Path -LiteralPath (Join-Path $TomcatBase 'webapps')).Path
$oldWar = Join-Path $webapps 'casino.war'
$oldApp = Join-Path $webapps 'casino'
Show-LauncherProgress 12 '기존 DB 설정과 빌드 파일 준비'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$work = Join-Path $WorkRoot "build-$stamp"
New-Item -ItemType Directory -Path $work -Force | Out-Null
$build = Join-Path $work 'backend'
New-Item -ItemType Directory -Path $build | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'backend/pom.xml') -Destination $build
Copy-Item -LiteralPath (Join-Path $root 'backend/src') -Destination $build -Recurse

# Preserve the server's working database credentials from the deployed app first.
$dbFile = Join-Path $build 'src/main/resources/db.properties'
$deployedDb = Join-Path $oldApp 'WEB-INF/classes/db.properties'
if (Test-Path -LiteralPath $deployedDb) {
    Copy-Item -LiteralPath $deployedDb -Destination $dbFile -Force
} elseif (Test-Path -LiteralPath $oldWar) {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [IO.Compression.ZipFile]::OpenRead($oldWar)
    try {
        $entry = $zip.GetEntry('WEB-INF/classes/db.properties')
        if ($entry) { [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $dbFile, $true) }
    } finally { $zip.Dispose() }
}
if (!(Test-Path -LiteralPath $dbFile)) { throw 'db.properties not found. Restore the server DB configuration before building.' }

# The repository contains both UTF-8 and older CP949 Java source files. Normalize only this temporary build copy.
try { [Text.Encoding]::RegisterProvider([Text.CodePagesEncodingProvider]::Instance) } catch { }
$strictUtf8 = New-Object Text.UTF8Encoding($false, $true)
$plainUtf8 = New-Object Text.UTF8Encoding($false)
$cp949 = [Text.Encoding]::GetEncoding(949)
Get-ChildItem -LiteralPath (Join-Path $build 'src/main/java') -Filter '*.java' -Recurse -File | ForEach-Object {
    $bytes = [IO.File]::ReadAllBytes($_.FullName)
    try { $content = $strictUtf8.GetString($bytes).TrimStart([char]0xFEFF) }
    catch [Text.DecoderFallbackException] { $content = $cp949.GetString($bytes) }
    [IO.File]::WriteAllText($_.FullName, $content, $plainUtf8)
}

# Maven builds Spring automatically. No Eclipse or manually installed Spring is needed.
Show-LauncherProgress 20 'Maven 및 Java 준비'
$maven = Get-Command mvn.cmd -ErrorAction SilentlyContinue
if ($maven) { $mvn = $maven.Source }
else {
    $version = '3.9.12'
    $toolsPath = Join-Path $WorkRoot 'tools'
    New-Item -ItemType Directory -Force -Path $toolsPath | Out-Null
    $mvn = Join-Path $toolsPath "apache-maven-$version\bin\mvn.cmd"
    if (!(Test-Path -LiteralPath $mvn)) {
        $archive = Join-Path $toolsPath "apache-maven-$version-bin.zip"
        $url = "https://archive.apache.org/dist/maven/maven-3/$version/binaries/apache-maven-$version-bin.zip"
        Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $archive -TimeoutSec 120
        $checksumText = [string](Invoke-WebRequest -UseBasicParsing -Uri "$url.sha512" -TimeoutSec 30).Content
        if ([string]::IsNullOrWhiteSpace($checksumText)) { throw 'Maven 체크섬 응답이 비어 있습니다. 네트워크 연결을 확인하세요.' }
        $checksum = $checksumText.Trim().Split(' ')[0]
        if ((Get-ContentHash $archive SHA512) -ne $checksum) { throw 'Maven checksum verification failed.' }
        Expand-Archive -LiteralPath $archive -DestinationPath $toolsPath -Force
    }
}
if (!(Get-Command java.exe -ErrorAction SilentlyContinue)) { throw 'JDK 11 or higher must be installed and available in PATH.' }
Show-LauncherProgress 30 'Spring 백엔드 빌드 중'
Push-Location $build
try {
    & $mvn '-B' '-ntp' '-Dproject.build.sourceEncoding=UTF-8' '-Dproject.reporting.outputEncoding=UTF-8' clean package
    Assert-Exit 'Maven build'
} finally { Pop-Location }
$wars = @(Get-ChildItem -LiteralPath (Join-Path $build 'target') -Filter '*.war' -File)
if ($wars.Count -ne 1) { throw 'Expected one built WAR file.' }
$war = $wars[0].FullName
Write-Host "Built: $war"
if ($BuildOnly) { Show-LauncherProgress 100 'WAR 빌드 확인 완료'; return }


$env:CATALINA_HOME = $TomcatPath
$env:CATALINA_BASE = $TomcatBase
$frontend = Join-Path $root 'frontend'
$realtime = Join-Path $root 'realtime-server'
$logDir = Join-Path $WorkRoot "logs\$stamp"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$npm = (Get-Command npm.cmd).Source
$node = (Get-Command node.exe).Source

function Get-PortOwners([int]$Port) {
    if (Get-Command Get-NetTCPConnection -ErrorAction SilentlyContinue) {
        @(Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique)
    } else {
        @(netstat.exe -ano -p tcp | ForEach-Object {
            if ($_ -match '^\s*TCP\s+\S+:(\d+)\s+\S+\s+LISTENING\s+(\d+)\s*$' -and [int]$Matches[1] -eq $Port) { [int]$Matches[2] }
        } | Select-Object -Unique)
    }
}
function Wait-Port([int]$Port, [bool]$Listening, [int]$Seconds) {
    $end = (Get-Date).AddSeconds($Seconds)
    do {
        if (((Get-PortOwners $Port).Count -gt 0) -eq $Listening) { return $true }
        Start-Sleep -Milliseconds 500
    } while ((Get-Date) -lt $end)
    return $false
}
function Http-Status([string]$Url, [string]$Method = 'GET') {
    try { return [int](Invoke-WebRequest -UseBasicParsing -Uri $Url -Method $Method -TimeoutSec 3).StatusCode }
    catch { if ($_.Exception.Response) { return [int]$_.Exception.Response.StatusCode }; return 0 }
}
function Is-Realtime([int]$Port) {
    try {
        $health = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/health" -TimeoutSec 3
        return $health.service -eq 'aureum-realtime-server'
    } catch { return $false }
}
function Stop-NodePort([int]$Port, [string]$Kind, [switch]$CheckOnly) {
    $owners = Get-PortOwners $Port
    if (!$owners.Count) { return }
    foreach ($owner in $owners) {
        $process = Get-CimInstance Win32_Process -Filter "ProcessId=$owner" -ErrorAction Stop
        if ($process.Name -ne 'node.exe') { throw "Port $Port belongs to another program ($($process.Name)). No process was stopped." }
        if ($Kind -eq 'Vue') {
            if ([string]::IsNullOrWhiteSpace($process.CommandLine)) { throw '실행 중인 Vue 프로세스 경로를 확인할 수 없습니다. 기존 Vue 서버 창을 닫은 뒤 다시 실행하세요.' }
            $line = $process.CommandLine.Replace('/','\')
            $repoPathWindows = $root.Replace('/','\')
            if ($line.IndexOf($repoPathWindows,[StringComparison]::OrdinalIgnoreCase) -lt 0 -or $line -notmatch 'vite') {
                throw 'Port 5173 does not belong to this Casino project. Close that server first.'
            }
        } elseif (!(Is-Realtime $Port)) { throw "Port $Port is not the Casino realtime server." }
    }
    if ($CheckOnly) { return }
    foreach ($owner in $owners) { Stop-Process -Id $owner -ErrorAction Stop }
    if (!(Wait-Port $Port $false 15)) { throw "Port $Port did not close." }
}
function Stop-Tomcat([switch]$CheckOnly) {
    if (!(Get-PortOwners 8081).Count) { return }
    if (Is-Realtime 8081) { Stop-NodePort 8081 'Realtime' -CheckOnly:$CheckOnly; return }
    foreach ($owner in (Get-PortOwners 8081)) {
        $process = Get-CimInstance Win32_Process -Filter "ProcessId=$owner" -ErrorAction Stop
        if ($process.CommandLine -notmatch 'org\.apache\.catalina\.startup\.Bootstrap' -and $process.Name -notmatch '^Tomcat') {
            throw 'Port 8081 is occupied by a different application.'
        }
    }
    if ($CheckOnly) { return }
    & (Join-Path $TomcatPath 'bin/shutdown.bat')
    if (!(Wait-Port 8081 $false 30)) { throw 'Tomcat did not stop. Close the existing Tomcat console/service and run again.' }
}
function Start-Tomcat {
    $catalina = Join-Path $TomcatPath 'bin/catalina.bat'
    $arguments = '/d /s /c ""' + $catalina + '" run"'
    $script:tomcatProcess = Start-Process -FilePath $env:ComSpec -ArgumentList $arguments -WorkingDirectory (Join-Path $TomcatPath 'bin') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDir 'tomcat.log') -RedirectStandardError (Join-Path $logDir 'tomcat-error.log')
    if (!(Wait-Port 8081 $true 60)) { throw 'Tomcat did not open port 8081.' }
}
function Ensure-NpmDependencies([string]$Folder, [string]$Label, [string]$RequiredFile) {
    $lock = Join-Path $Folder 'package-lock.json'
    $manifest = Join-Path $Folder 'package.json'
    if (!(Test-Path -LiteralPath $lock)) { throw "$Label package-lock.json is missing." }
    $hash = (Get-ContentHash $lock) + ':' + (Get-ContentHash $manifest)
    $marker = Join-Path $Folder 'node_modules/.cash-no-launcher-lock'
    if ((Test-Path -LiteralPath (Join-Path $Folder $RequiredFile)) -and (Test-Path -LiteralPath $marker) -and ([string][IO.File]::ReadAllText($marker)).Trim() -eq $hash) { return }
    Push-Location $Folder
    try { & $npm ci --no-audit --no-fund; Assert-Exit "$Label npm ci" }
    finally { Pop-Location }
    [IO.File]::WriteAllText($marker, $hash)
}
function Start-Realtime {
    $env:PORT = [string]$RealtimePort
    $env:SPRING_API_URL = 'http://127.0.0.1:8081/casino/api'
    $origins = @('http://localhost:5173','http://127.0.0.1:5173',"http://${env:COMPUTERNAME}:5173")
    $origins += @(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notmatch '^(127\.|169\.254\.)' } | ForEach-Object { "http://$($_.IPAddress):5173" })
    try {
        $origins += @([Net.Dns]::GetHostAddresses([Net.Dns]::GetHostName()) | Where-Object { $_.AddressFamily -eq [Net.Sockets.AddressFamily]::InterNetwork -and $_.IPAddressToString -notmatch '^(127\.|169\.254\.)' } | ForEach-Object { "http://$($_.IPAddressToString):5173" })
    } catch { }
    $envFile = Join-Path $realtime '.env'
    if (Test-Path -LiteralPath $envFile) {
        $match = [regex]::Match((Get-Content -Raw -LiteralPath $envFile), '(?m)^\s*FRONTEND_URL\s*=\s*([^\r\n]+)')
        if ($match.Success) { $origins += $match.Groups[1].Value.Trim().Trim('"').Trim("'").Split(',') }
    }
    $env:FRONTEND_URL = (($origins | Where-Object { ![string]::IsNullOrWhiteSpace([string]$_) } | ForEach-Object { $_.Trim() } | Select-Object -Unique) -join ',')
    $script:nodeProcess = Start-Process -FilePath $node -ArgumentList 'src/server.js' -WorkingDirectory $realtime -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDir 'realtime.log') -RedirectStandardError (Join-Path $logDir 'realtime-error.log')
    if (!(Wait-Port $RealtimePort $true 30) -or !(Is-Realtime $RealtimePort)) { throw 'Realtime server failed. Check realtime-error.log.' }
}
function Start-Vue {
    if ($scene -match 'VITE_SOCKET_URL' -and $SocketProxyEnabled) { $env:VITE_SOCKET_URL = '/' }
    $env:CASH_NO_REALTIME_TARGET = "http://127.0.0.1:$RealtimePort"
    Push-Location $frontend
    try { & $node 'scripts/ensure-camera-runtime.mjs'; Assert-Exit 'Camera runtime preparation' }
    finally { Pop-Location }
    $viteEntry = Join-Path $frontend 'node_modules/vite/bin/vite.js'
    $viteArguments = '"' + $viteEntry + '" --host 0.0.0.0 --port 5173 --strictPort'
    $script:vueProcess = Start-Process -FilePath $node -ArgumentList $viteArguments -WorkingDirectory $frontend -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDir 'vue.log') -RedirectStandardError (Join-Path $logDir 'vue-error.log')
    if (!(Wait-Port 5173 $true 30)) { throw 'Vue server failed. Check vue-error.log.' }
}
function Test-Backend {
    $checks = @(@('/health','GET',200),@('/secret-keys/progress','POST',401),@('/skins','GET',401),@('/blackjack/join','POST',401))
    $deadline = (Get-Date).AddSeconds(60)
    do {
        $passed = $true
        foreach ($check in $checks) { if ((Http-Status ('http://127.0.0.1:8081/casino/api'+$check[0]) $check[1]) -ne $check[2]) { $passed = $false } }
        if ($passed) { break }; Start-Sleep -Seconds 2
    } while ((Get-Date) -lt $deadline)
    if (!$passed) { throw 'Backend endpoint verification failed; see Tomcat logs.' }
}

Show-LauncherProgress 45 '기존 서버 3개 확인 및 종료'
Stop-NodePort 5173 'Vue' -CheckOnly
Stop-NodePort $RealtimePort 'Realtime' -CheckOnly
Stop-Tomcat -CheckOnly
Stop-NodePort 5173 'Vue'
Stop-NodePort $RealtimePort 'Realtime'
Stop-Tomcat
Show-LauncherProgress 55 'Vue 및 Node 의존성 업데이트'
Ensure-NpmDependencies $frontend 'Vue' 'node_modules/vite/bin/vite.js'
Ensure-NpmDependencies $realtime 'Realtime' 'node_modules/socket.io/package.json'

Show-LauncherProgress 65 '이전 WAR 백업 및 새 WAR 배포'
$backup = Join-Path $TomcatBase "casino-backups\$stamp"
New-Item -ItemType Directory -Path $backup -Force | Out-Null
# The former deployment is moved out of webapps so Tomcat cannot deploy it twice.
foreach ($p in @($oldWar,$oldApp)) {
    if (Test-Path -LiteralPath $p) {
        $resolved = (Resolve-Path -LiteralPath $p).Path
        if ((Split-Path -Parent $resolved) -ne $webapps) { throw "Unexpected casino deployment path: $resolved" }
        Move-Item -LiteralPath $resolved -Destination $backup
    }
}
Copy-Item -LiteralPath $war -Destination $oldWar
Show-LauncherProgress 72 '톰캣 재시작 및 API 확인'
Start-Tomcat
Test-Backend
Show-LauncherProgress 82 'Node 실시간 서버 재시작'
Start-Realtime
Show-LauncherProgress 90 'Vue 서버 재시작'
Start-Vue
Show-LauncherProgress 95 '접속 및 WebSocket 최종 확인'
$deadline = (Get-Date).AddSeconds(30)
do {
    $webOk = (Http-Status 'http://127.0.0.1:5173/login') -eq 200
    $proxyOk = (Http-Status 'http://127.0.0.1:5173/casino/api/health') -eq 200
    $socketOk = $false
    try {
        $socketPort = if ($SocketProxyEnabled) { 5173 } else { $RealtimePort }
        $socket = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$socketPort/socket.io/?EIO=4&transport=polling" -TimeoutSec 3
        $socketOk = $socket.StatusCode -eq 200 -and $socket.Content -match '^0\{.*"sid"'
    } catch { }
    if ($webOk -and $proxyOk -and $socketOk) { break }; Start-Sleep -Seconds 2
} while ((Get-Date) -lt $deadline)
if (!$webOk -or !$proxyOk -or !$socketOk) { throw "End-to-end check failed. Logs: $logDir" }
Write-Host ''
Show-LauncherProgress 100 '전체 서버 업데이트 및 재시작 완료'

Write-Host 'SUCCESS - Casino server update and all three server restarts completed.' -ForegroundColor Green
Write-Host 'Vue      : 5173'
Write-Host 'Tomcat   : 8081'
Write-Host "Realtime : $RealtimePort"
Write-Host "Previous WAR and application backup: $backup"
Write-Host "Logs: $logDir"
Write-Host 'The existing team connection BAT can be used again now.'
