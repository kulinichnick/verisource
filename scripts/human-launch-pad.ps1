param(
  [switch]$SkipPush,
  [switch]$SkipBrowser
)

$ErrorActionPreference = "Stop"
$MonorepoRoot = Split-Path -Parent $PSScriptRoot
$WpZipPath = "C:\Antigravity\VeriSource\GEO MCP Engine\wordpress-plugin\verisource-ai-facts-geo-connector-wp-v1.0.1.zip"
if (-not (Test-Path $WpZipPath)) {
  $WpZipPath = Join-Path $MonorepoRoot "build\verisource-ai-facts-geo-connector-wp-v1.0.1.zip"
}
$DnsTxtToken = "wordpressorg-kulinichnick-verification"

Write-Host ""
Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host "  VERISOURCE DESKTOP LAUNCH PAD (M161 · 50/50 AGENCIES + 550 REPORTS)" -ForegroundColor Cyan
Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host ""

Push-Location $MonorepoRoot
try {
  Write-Host "[1/4] Git working tree status:" -ForegroundColor Yellow
  git status -sb

  if (-not $SkipPush) {
    Write-Host ""
    Write-Host "[2/4] Pushing main -> origin/main (triggers Vercel production deploy)..." -ForegroundColor Yellow
    git push origin main
    Write-Host "  OK: origin/main updated." -ForegroundColor Green
  } else {
    Write-Host "[2/4] Skipped git push (-SkipPush)." -ForegroundColor DarkGray
  }
} finally {
  Pop-Location
}

Write-Host ""
Write-Host "[3/4] Copying WordPress.org DNS TXT token to clipboard..." -ForegroundColor Yellow
Set-Clipboard -Value $DnsTxtToken
Write-Host "  Clipboard set -> $DnsTxtToken" -ForegroundColor Green
Write-Host "  Cloudflare DNS -> verisource.dev -> Add Record: Type=TXT, Name=@, Content=$DnsTxtToken" -ForegroundColor Gray

if (-not $SkipBrowser) {
  Write-Host ""
  Write-Host "[4/4] Opening WP v1.0.1 ZIP in Explorer + 4 logged-in Chrome tabs..." -ForegroundColor Yellow
  if (Test-Path $WpZipPath) {
    Start-Process "explorer.exe" -ArgumentList "/select,`"$WpZipPath`""
  }
  Start-Process "https://dash.cloudflare.com/"
  Start-Process "https://wordpress.org/plugins/developers/add/"
  Start-Process "https://github.com/punkpeye/awesome-remote-mcp-servers/pull/5315"
  Start-Process "https://news.ycombinator.com/item?id=50698042"

  Write-Host ""
  Write-Host "Next 90-second checklist:" -ForegroundColor Cyan
  Write-Host "  1. Cloudflare tab: Add TXT @ = wordpressorg-kulinichnick-verification (already in Ctrl+V) and confirm on https://dns.google/query?name=verisource.dev&rr_type=TXT."
  Write-Host "  2. WordPress.org tab: Confirm verisource-ai-facts-geo-connector-wp-v1.0.1.zip is uploaded, then reply to plugins@wordpress.org in kulinichnick@gmail.com once dns.google shows the TXT."
  Write-Host "  3. GitHub PR #5315 tab: Comment that Glama connector dev.verisource/mcp is live with A/A/A Security, License, and Quality scores + badge in README.md."
  Write-Host "  4. Open growth_ops/queue/TODAY_ACTION_DASHBOARD.md for your 50/50 verified SEO/GEO agency LinkedIn notes (2/day) + 8 warm multi-open follow-ups."
  Write-Host "  5. Once Vercel finishes deploying (~60s), ping IndexNow: node scripts/growth_workflows/ops-gsc-heal.mjs --ping-indexnow"
  Write-Host ""
} else {
  Write-Host "[4/4] Skipped opening Explorer and browser tabs (-SkipBrowser)." -ForegroundColor DarkGray
}
