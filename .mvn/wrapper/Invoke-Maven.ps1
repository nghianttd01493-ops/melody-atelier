$mavenVersion = "3.9.9"
$distUrl = "https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/$mavenVersion/apache-maven-$mavenVersion-bin.zip"
$wrapperDir = Join-Path $env:USERPROFILE ".m2\wrapper\dists\apache-maven-$mavenVersion"
$mvnCmd = Join-Path $wrapperDir "apache-maven-$mavenVersion\bin\mvn.cmd"

# 1. Auto-detect valid JAVA_HOME across Oracle JDK, Eclipse Adoptium, and JetBrains .jdks
if (-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME "bin\java.exe"))) {
    $detected = $null
    $props = cmd /c "java -XshowSettings:properties -version 2>&1"
    foreach ($line in $props) {
        if ($line -match "java\.home\s*=\s*(.+)$") {
            $detected = $Matches[1].Trim()
            break
        }
    }
    if (-not $detected -or -not (Test-Path (Join-Path $detected "bin\java.exe"))) {
        $searchRoots = @("C:\Program Files\Java", "C:\Program Files\Eclipse Adoptium", "$env:USERPROFILE\.jdks")
        foreach ($root in $searchRoots) {
            if (Test-Path $root) {
                $cand = Get-ChildItem $root -Directory -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -First 1
                if ($cand -and (Test-Path (Join-Path $cand.FullName "bin\java.exe"))) {
                    $detected = $cand.FullName
                    break
                }
            }
        }
    }
    if ($detected -and (Test-Path (Join-Path $detected "bin\java.exe"))) {
        $env:JAVA_HOME = $detected
        $env:PATH = "$detected\bin;$env:PATH"
    } else {
        Write-Host "[ERROR] Khong tim thay JDK 17+ hop le tren may (JAVA_HOME chua duoc cau hinh)." -ForegroundColor Red
        Write-Host "Vui long cai dat JDK 17 hoac JDK 21 (Adoptium Temurin / Oracle JDK) hoac mo du an bang IntelliJ IDEA / Eclipse." -ForegroundColor Yellow
        exit 1
    }
}

Write-Host "[Maven Wrapper] Using JAVA_HOME = $env:JAVA_HOME"

# 2. Ensure Apache Maven binary is cached
if (-not (Test-Path $mvnCmd)) {
    Write-Host "[Maven Wrapper] Downloading Apache Maven $mavenVersion..."
    New-Item -ItemType Directory -Force -Path $wrapperDir -ErrorAction Stop | Out-Null
    $zipPath = Join-Path $wrapperDir "maven.zip"
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $distUrl -OutFile $zipPath -UseBasicParsing -ErrorAction Stop
    Expand-Archive -Path $zipPath -DestinationPath $wrapperDir -Force -ErrorAction Stop
    Remove-Item $zipPath -Force -ErrorAction SilentlyContinue
}

# 3. Execute Maven
$argLine = ($args | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }) -join ' '
cmd /c "`"$mvnCmd`" $argLine"
exit $LASTEXITCODE
