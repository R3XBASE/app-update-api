# PowerShell 5.1+ / 7+ (Windows, Linux, macOS): cek update aplikasi lewat app-update-api
# Pakai: ./check_update.ps1 [-Pkg package_atau_link] [-Current versi_terpasang]
param(
    [string]$Pkg = "com.example.app", # package id atau link Play Store
    [string]$Current = "1.0.0",       # versi yang terpasang
    [string]$Since = ""               # opsional: timestamp update (detik/ms), untuk app tanpa nomor versi
)

$Api = "https://app-update-api.r3xbasedevs.workers.dev/check"

$query = "pkg=$([uri]::EscapeDataString($Pkg))&version=$([uri]::EscapeDataString($Current))"
if ($Since) { $query += "&since=$([uri]::EscapeDataString($Since))" }

try {
    $res = Invoke-RestMethod -Uri "${Api}?$query" -TimeoutSec 15
} catch {
    Write-Host "Cek update gagal: $($_.Exception.Message)"
    exit 1
}

$tgl = "Update terakhir: $($res.updated_text)"
switch ($res.status) {
    "UPDATE"     { Write-Host "Ada update! Terpasang: $Current, terbaru: $($res.latest)`n$tgl" }
    "LATEST"     { Write-Host "Sudah versi terbaru ($($res.latest))" }
    "NO_VERSION" { Write-Host "Play Store tidak menampilkan nomor versi untuk app ini.`n$tgl`nIsi -Since untuk deteksi lewat tanggal update." }
    default      { Write-Host "Versi tidak bisa dibandingkan. Terbaru di Play Store: $($res.latest)`n$tgl" }
}
