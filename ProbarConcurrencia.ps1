<#
.SYNOPSIS
    Ejecuta la prueba aislada de concurrencia (2 hilos compitiendo por la ultima vacante)
    sobre una base de datos MySQL o TiDB dedicada a pruebas.
.DESCRIPTION
    Bloquea explicitamente cualquier intento de ejecutarse contra capacitacion_db.
    Requiere que el esquema V1 + tabla curso/participante/inscripcion + V2 exista en la BD de pruebas aislada.
.EXAMPLE
    .\ProbarConcurrencia.ps1 -TestDbName "capacitacion_test" -TestDbHost "127.0.0.1" -TestDbPort "3306" -TestDbUser "root" -DisableTls
#>
param(
    [Parameter(Mandatory = $true)]
    [string]$TestDbName,
    [string]$TestDbHost = '',
    [string]$TestDbPort = '',
    [string]$TestDbUser = '',
    [switch]$DisableTls
)

$ErrorActionPreference = 'Stop'
if ($TestDbName.Trim().ToLowerInvariant() -eq 'capacitacion_db') {
    throw 'OPERACION BLOQUEADA: Nunca ejecutes pruebas de concurrencia sobre capacitacion_db. Usa una base de datos aislada.'
}

$source = Join-Path $PSScriptRoot 'backend\scripts\PruebaConcurrenciaTiDB.java'
$mysqlJar = Get-ChildItem -Path (Join-Path $HOME '.m2\repository\com\mysql\mysql-connector-j') -Filter 'mysql-connector-j-*.jar' -Recurse -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1 -ExpandProperty FullName
if (!$mysqlJar) {
    throw 'No se encontro mysql-connector-j en ~/.m2.'
}

$javaExe = if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
    Join-Path $env:JAVA_HOME 'bin\java.exe'
} else {
    'java'
}

$loaded = @()
try {
    $envPath = Join-Path $PSScriptRoot '.env'
    $envMap = @{}
    if (Test-Path $envPath) {
        foreach ($line in Get-Content -Encoding UTF8 $envPath) {
            if ($line -match '^(DB_HOST|DB_PORT|DB_USER|TIDB_TRUSTSTORE_URL)=(.+)$') {
                $envMap[$Matches[1]] = $Matches[2]
            }
        }
    }

    $pairs = @{
        TEST_DB_NAME = $TestDbName.Trim()
        TEST_DB_HOST = if ($TestDbHost) { $TestDbHost } else { $envMap['DB_HOST'] }
        TEST_DB_PORT = if ($TestDbPort) { $TestDbPort } else { $envMap['DB_PORT'] }
        TEST_DB_USER = if ($TestDbUser) { $TestDbUser } else { $envMap['DB_USER'] }
        TEST_DB_TLS  = if ($DisableTls) { 'false' } else { 'true' }
    }
    if (!$DisableTls -and $envMap['TIDB_TRUSTSTORE_URL']) {
        $pairs['TIDB_TRUSTSTORE_URL'] = $envMap['TIDB_TRUSTSTORE_URL']
    }

    foreach ($k in $pairs.Keys) {
        [Environment]::SetEnvironmentVariable($k, $pairs[$k], 'Process')
        $loaded += $k
    }

    if (![Environment]::GetEnvironmentVariable('TEST_DB_PASSWORD')) {
        $sec = Read-Host "Contrasena de la base de pruebas aislada ($($pairs['TEST_DB_NAME']))" -AsSecureString
        [Environment]::SetEnvironmentVariable('TEST_DB_PASSWORD', [Net.NetworkCredential]::new('', $sec).Password, 'Process')
        $loaded += 'TEST_DB_PASSWORD'
    }
    if (!$DisableTls -and ![Environment]::GetEnvironmentVariable('TIDB_TRUSTSTORE_PASSWORD')) {
        $secretsFile = Join-Path $PSScriptRoot '.env.local.secrets'
        $keys = if (Test-Path $secretsFile) { Import-Clixml $secretsFile } else { @{} }
        $sec = if ($keys['TIDB_TRUSTSTORE_PASSWORD']) {
            ConvertTo-SecureString $keys['TIDB_TRUSTSTORE_PASSWORD']
        } else {
            Read-Host 'Contrasena del truststore PKCS12' -AsSecureString
        }
        [Environment]::SetEnvironmentVariable('TIDB_TRUSTSTORE_PASSWORD', [Net.NetworkCredential]::new('', $sec).Password, 'Process')
        $loaded += 'TIDB_TRUSTSTORE_PASSWORD'
    }

    & $javaExe -cp $mysqlJar $source
    if ($LASTEXITCODE -ne 0) {
        throw "La prueba de concurrencia fallo con codigo $LASTEXITCODE"
    }
} finally {
    foreach ($name in $loaded) {
        [Environment]::SetEnvironmentVariable($name, $null, 'Process')
    }
}
