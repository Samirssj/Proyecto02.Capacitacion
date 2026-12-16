<#
.SYNOPSIS
    Procedimiento seguro para promover una cuenta existente a rol ADMIN en capacitacion_db.
.DESCRIPTION
    - No incluye credenciales ni contrasenas predeterminadas.
    - Reutiliza la configuracion TLS con VERIFY_IDENTITY y truststore PKCS12 (.env + .env.local.secrets).
    - Verifica la cuenta y su estado actual antes de pedir confirmacion explicita.
    - Incrementa revision y version para revocar sesiones JWT previas inmediatamente.
    - No imprime contrasenas, tokens ni secretos en consola.
.EXAMPLE
    .\PromoverAdmin.ps1 -Email "usuario@institucion.edu.pe" -DryRun
    .\PromoverAdmin.ps1 -Email "usuario@institucion.edu.pe"
#>
param(
    [Parameter(Mandatory = $true)]
    [string]$Email,
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$normalizedEmail = $Email.Trim().ToLowerInvariant()
if ($normalizedEmail -notmatch '^[^@\s]+@[^@\s]+\.[^@\s]+$') {
    throw 'Ingresa un correo electronico valido.'
}

$toolSource = Join-Path $PSScriptRoot 'backend\scripts\PromoteAdminTool.java'
if (!(Test-Path $toolSource)) {
    throw "No se encontro la herramienta JDBC: $toolSource"
}

$mysqlJar = Get-ChildItem -Path (Join-Path $HOME '.m2\repository\com\mysql\mysql-connector-j') -Filter 'mysql-connector-j-*.jar' -Recurse -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1 -ExpandProperty FullName
if (!$mysqlJar) {
    throw 'No se encontro mysql-connector-j en el repositorio Maven local (~/.m2). Ejecuta primero la compilacion del backend.'
}

$javaExe = if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
    Join-Path $env:JAVA_HOME 'bin\java.exe'
} else {
    'java'
}

$loaded = @()
try {
    $envPath = Join-Path $PSScriptRoot '.env'
    if (Test-Path $envPath) {
        foreach ($line in Get-Content -Encoding UTF8 $envPath) {
            if ($line -match '^(DB_HOST|DB_PORT|DB_NAME|DB_USER|TIDB_TRUSTSTORE_URL)=(.+)$') {
                $name = $Matches[1]
                if (![Environment]::GetEnvironmentVariable($name)) {
                    [Environment]::SetEnvironmentVariable($name, $Matches[2], 'Process')
                    $loaded += $name
                }
            }
        }
    }

    $secretsFile = Join-Path $PSScriptRoot '.env.local.secrets'
    $keys = @{}
    if (Test-Path $secretsFile) { $keys = Import-Clixml $secretsFile }

    foreach ($name in 'TIDB_PASSWORD', 'TIDB_TRUSTSTORE_PASSWORD') {
        if ([Environment]::GetEnvironmentVariable($name)) { continue }
        $secureVal = if ($keys[$name]) {
            ConvertTo-SecureString $keys[$name]
        } else {
            Read-Host "Ingresa $name" -AsSecureString
        }
        if (!$secureVal.Length) { throw "Falta la credencial requerida: $name" }
        [Environment]::SetEnvironmentVariable($name, [Net.NetworkCredential]::new('', $secureVal).Password, 'Process')
        $loaded += $name
    }

    Write-Host ''
    Write-Host '=== Verificacion de cuenta existente (solo lectura) ===' -ForegroundColor Cyan
    $inspectOut = & $javaExe -cp $mysqlJar $toolSource inspect $normalizedEmail 2>&1
    $inspectCode = $LASTEXITCODE
    if ($inspectCode -eq 3) {
        throw "No existe una cuenta registrada con el correo '$normalizedEmail'. El usuario debe registrarse primero en la plataforma."
    }
    if ($inspectCode -ne 0) {
        throw "Error al consultar la cuenta en TiDB Cloud (codigo $inspectCode)."
    }

    $meta = @{}
    foreach ($line in $inspectOut) {
        if ($line -match '^([A-Z_]+)=(.*)$') { $meta[$Matches[1]] = $Matches[2] }
    }

    Write-Host ("  ID       : {0}" -f $meta['ACCOUNT_ID'])
    Write-Host ("  Correo   : {0}" -f $meta['ACCOUNT_EMAIL'])
    Write-Host ("  Rol      : {0}" -f $meta['ACCOUNT_ROLE'])
    Write-Host ("  Revision : {0}" -f $meta['ACCOUNT_REVISION'])
    Write-Host ("  Version  : {0}" -f $meta['ACCOUNT_VERSION'])

    if ($meta['ACCOUNT_ROLE'] -eq 'ADMIN') {
        Write-Host ''
        Write-Host 'La cuenta ya posee el rol ADMIN. No se realizaron cambios.' -ForegroundColor Yellow
        return
    }

    if ($DryRun) {
        Write-Host ''
        Write-Host 'Modo -DryRun activo: la cuenta es elegible para promocion. No se realizaron cambios.' -ForegroundColor Green
        return
    }

    Write-Host ''
    Write-Host 'ATENCION: Esta accion otorgara permisos administrativos completos y revocara las sesiones activas de la cuenta.' -ForegroundColor Yellow
    $confirmation = Read-Host "Escribe exactamente PROMOVER para confirmar la promocion de '$normalizedEmail'"
    if ($confirmation -ne 'PROMOVER') {
        Write-Host 'Operacion cancelada por el operador. No se modifico la base de datos.' -ForegroundColor Yellow
        return
    }

    $promoteOut = & $javaExe -cp $mysqlJar $toolSource promote $normalizedEmail 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "No se pudo completar la promocion administrativa (codigo $LASTEXITCODE)."
    }

    $res = @{}
    foreach ($line in $promoteOut) {
        if ($line -match '^([A-Z_]+)=(.*)$') { $res[$Matches[1]] = $Matches[2] }
    }

    Write-Host ''
    Write-Host 'Promocion completada de forma segura.' -ForegroundColor Green
    Write-Host ("  ID            : {0}" -f $res['ACCOUNT_ID'])
    Write-Host ("  Correo        : {0}" -f $res['ACCOUNT_EMAIL'])
    Write-Host ("  Nuevo rol     : {0}" -f $res['NEW_ROLE'])
    Write-Host ("  Nueva revision: {0} (sesiones previas revocadas)" -f $res['NEW_REVISION'])
    Write-Host '  Siguiente paso: el administrador debe iniciar sesion nuevamente para obtener un token con rol ADMIN.'
} finally {
    foreach ($name in $loaded) {
        [Environment]::SetEnvironmentVariable($name, $null, 'Process')
    }
}
