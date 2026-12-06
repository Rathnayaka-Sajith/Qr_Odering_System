$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $secret = Read-Host 'Choose a password for the seeded super admin (at least 12 characters)' -AsSecureString
    $credential = [pscredential]::new('super-admin', $secret)
    # Pass the password through stdin so it stays out of the process arguments and history.
    $encoded = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($credential.GetNetworkCredential().Password))
    $encoded | node --env-file=.env.local scripts/initialize-super-admin.cjs
    if ($LASTEXITCODE -ne 0) { throw 'Super-admin setup did not complete.' }
} finally {
    Remove-Variable secret, credential, encoded -ErrorAction SilentlyContinue
    Pop-Location
}
