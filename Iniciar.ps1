$ErrorActionPreference = 'Stop'
$loaded = @()
try {
    foreach ($line in Get-Content -Encoding UTF8 "$PSScriptRoot\.env") {
        if ($line -match '^(DB_HOST|DB_PORT|DB_NAME|DB_USER|TIDB_TRUSTSTORE_URL|FRONTEND_ORIGIN|COOKIE_SECURE|DNI_API_ENABLED|DNI_API_URL)=(.+)$') {
            $name = $Matches[1]
            if (![Environment]::GetEnvironmentVariable($name)) {
                [Environment]::SetEnvironmentVariable($name,$Matches[2],'Process')
                $loaded += $name
            }
        }
    }
    $file = Join-Path $PSScriptRoot '.env.local.secrets'
    $keys = @{}
    if (Test-Path $file) { $keys = Import-Clixml $file }
    foreach ($name in 'TIDB_PASSWORD','TIDB_TRUSTSTORE_PASSWORD','JWT_SECRET') {
        if ([Environment]::GetEnvironmentVariable($name)) { continue }
        $value = if ($keys[$name]) { ConvertTo-SecureString $keys[$name] } else { Read-Host $name -AsSecureString }
        if (!$value.Length) { throw "Falta $name" }
        [Environment]::SetEnvironmentVariable($name,[Net.NetworkCredential]::new('', $value).Password,'Process')
        $loaded += $name
    }
    if (![Environment]::GetEnvironmentVariable('DNI_API_TOKEN') -and $keys['DNI_API_TOKEN']) {
        $dniSec = ConvertTo-SecureString $keys['DNI_API_TOKEN']
        if ($dniSec.Length) {
            [Environment]::SetEnvironmentVariable('DNI_API_TOKEN',[Net.NetworkCredential]::new('', $dniSec).Password,'Process')
            $loaded += 'DNI_API_TOKEN'
        }
    }
    Push-Location "$PSScriptRoot\backend"
    try { mvn spring-boot:run } finally { Pop-Location }
} finally {
    foreach ($name in $loaded) { [Environment]::SetEnvironmentVariable($name,$null,'Process') }
}
