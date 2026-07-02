#Requires -Version 5.1
<#
  Sets up 3D Print Everything on a fresh Windows machine:
    - Verifies/installs Node.js
    - Installs PrusaSlicer (the real slicing engine used by the Slicing feature)
    - Installs npm dependencies
    - Generates .env if missing (with a random AUTH_SECRET)
    - Runs database migrations
    - Seeds the initial admin user

  Run from the project root:  powershell -ExecutionPolicy Bypass -File setup.ps1
#>

$ErrorActionPreference = "Stop"

Write-Host "== 3D Print Everything setup ==" -ForegroundColor Cyan

# 1. Node.js
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
    Write-Host "Node.js not found. Installing via winget..." -ForegroundColor Yellow
    winget install --id OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements
    Write-Host "Node.js installed. You may need to restart this terminal for PATH changes to take effect." -ForegroundColor Yellow
} else {
    Write-Host "Node.js found: $(node -v)" -ForegroundColor Green
}

# 2. PrusaSlicer (required for the Slicing feature)
$prusaPaths = @(
    "$env:ProgramFiles\Prusa3D\PrusaSlicer\prusa-slicer-console.exe",
    "${env:ProgramFiles(x86)}\Prusa3D\PrusaSlicer\prusa-slicer-console.exe"
)
$prusaFound = $prusaPaths | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $prusaFound) {
    Write-Host "PrusaSlicer not found. Installing via winget..." -ForegroundColor Yellow
    winget install --id Prusa3D.PrusaSlicer --silent --accept-package-agreements --accept-source-agreements
} else {
    Write-Host "PrusaSlicer found: $prusaFound" -ForegroundColor Green
}

# 3. npm dependencies
Write-Host "Installing npm dependencies..." -ForegroundColor Cyan
npm install

# 4. .env
if (-not (Test-Path ".env")) {
    Write-Host "Creating .env..." -ForegroundColor Cyan
    $secret = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
    @"
DATABASE_URL="file:./dev.db"

AUTH_SECRET="$secret"

# AI assistant and voice narration keys are configured from within the app
# (Settings > AI Assistant) and stored in the database, not here. These are
# only used as a fallback if you'd rather set them via environment instead.
OPENROUTER_API_KEY=""
FISH_AUDIO_API_KEY=""
FISH_AUDIO_VOICE_ID=""
"@ | Out-File -FilePath ".env" -Encoding utf8
} else {
    Write-Host ".env already exists, leaving it alone." -ForegroundColor Green
}

# 5. Database
Write-Host "Generating Prisma client..." -ForegroundColor Cyan
npx prisma generate

Write-Host "Running database migrations..." -ForegroundColor Cyan
npx prisma migrate deploy

Write-Host "Seeding initial admin user..." -ForegroundColor Cyan
npm run db:seed

Write-Host ""
Write-Host "== Setup complete ==" -ForegroundColor Cyan
Write-Host "Start the app with:  npm run build; npm run start"
Write-Host "Or for development:  npm run dev"
Write-Host "Default login: admin@printcraft.local / admin123 (change this in Users after logging in)"
