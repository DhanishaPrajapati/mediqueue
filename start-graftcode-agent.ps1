param(
  [int]$GatewayPort = 8090,
  [int]$GatewayHttpPort = 8091,
  [int]$AgentPort = 5050
)

$ErrorActionPreference = 'Stop'
$Root = $PSScriptRoot

$GgPath = Get-Command gg -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
if (-not $GgPath) {
  $LocalGg = Join-Path $env:USERPROFILE '.grft\bin\gg.exe'
  if (Test-Path $LocalGg) {
    $GgPath = $LocalGg
  }
}

if (-not $GgPath) {
  Write-Host "Graftcode Gateway (gg.exe) not found. Installing via https://grft.dev/get..." -ForegroundColor Yellow
  $BinDir = Join-Path $env:USERPROFILE '.grft\bin'
  New-Item -ItemType Directory -Path $BinDir -Force | Out-Null
  iwr https://grft.dev/get | iex
}

Write-Host "Building graftcode-service..." -ForegroundColor Cyan
Push-Location (Join-Path $Root 'graftcode-service')
npm run build
Pop-Location

Write-Host "Starting Graftcode Gateway MCP endpoint on http://localhost:$GatewayPort/mcp..." -ForegroundColor Green
$ggProc = Start-Process -FilePath $GgPath -ArgumentList @(
  '--runtime', 'nodejs',
  '--modules', (Join-Path $Root 'graftcode-service'),
  '--port', $GatewayPort,
  '--httpPort', $GatewayHttpPort,
  '--corsAllowedOrigins=*',
  '--GSMU=0'
) -PassThru

$env:GRAFTCODE_MCP_URL = "http://localhost:$GatewayPort/mcp"
$env:AGENT_PORT = "$AgentPort"

Write-Host "Starting Autonomous MCP Agent on http://localhost:$AgentPort..." -ForegroundColor Green
$agentProc = Start-Process -FilePath 'node' -ArgumentList @(
  (Join-Path $Root 'agent\src\server.js')
) -PassThru

Write-Host ""
Write-Host "Running:" -ForegroundColor White
Write-Host "  - Graftcode Gateway Vision : http://localhost:$GatewayPort/GV"
Write-Host "  - Graftcode MCP Endpoint   : http://localhost:$GatewayPort/mcp"
Write-Host "  - Autonomous Agent API     : http://localhost:$AgentPort/api/agent/health"
Write-Host "  - Frontend AI Agent Console: run 'npm run dev' in frontend/ and open /ai-agent"
Write-Host ""
Write-Host "Press Ctrl+C to stop background processes or close their windows."
