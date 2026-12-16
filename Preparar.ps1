param([string]$CA = "$HOME\Downloads\isrgrootx1.pem")
$ErrorActionPreference = 'Stop'
$envFile = Join-Path $PSScriptRoot '.env'
$store = Join-Path $PSScriptRoot 'tidb.p12'
if ((Test-Path "$PSScriptRoot\.env.local.secrets") -or (Test-Path $envFile) -or (Test-Path $store)) { throw 'Ya existe .env o tidb.p12. Se conservan ambos.' }
function New-RandomSecret {
    $bytes = New-Object byte[] 48
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes); [Convert]::ToBase64String($bytes) } finally { $rng.Dispose() }
}
$keytool = Join-Path $env:JAVA_HOME 'bin\keytool.exe'
$info = & $keytool -printcert -file $CA
if ($LASTEXITCODE -ne 0 -or ($info -join '') -notmatch '96:BC:EC:06:26:49:76:F3:74:60:77:9A:CF:28:C5:A7:CF:E8:A3:C0:AA:E1:1A:8F:FC:EE:05:C0:BD:DF:08:C6') { throw 'Se esperaba ISRG Root X1' }
$env:TIDB_TRUSTSTORE_PASSWORD = New-RandomSecret
try {
    & $keytool -importcert -noprompt -alias tidb-ca -file $CA -keystore $store -storetype PKCS12 -storepass:env TIDB_TRUSTSTORE_PASSWORD
    if ($LASTEXITCODE -ne 0) { throw 'Error al importar CA' }
    $settings = (Get-Content -Raw "$PSScriptRoot\.env.example").Replace('file:///C:/Users/ACER/tidb.p12',([uri]$store).AbsoluteUri)
    $keys = @{
        TIDB_TRUSTSTORE_PASSWORD = (ConvertTo-SecureString $env:TIDB_TRUSTSTORE_PASSWORD -AsPlainText -Force | ConvertFrom-SecureString)
        JWT_SECRET = (ConvertTo-SecureString (New-RandomSecret) -AsPlainText -Force | ConvertFrom-SecureString)
    }
    $keys | Export-Clixml "$PSScriptRoot\.env.local.secrets"
    [IO.File]::WriteAllText($envFile,$settings)
} finally { Remove-Item Env:TIDB_TRUSTSTORE_PASSWORD }

