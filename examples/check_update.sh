#!/usr/bin/env bash
# Bash + curl (Linux, macOS, Termux): cek update aplikasi lewat app-update-api
# Pakai: ./check_update.sh [package_atau_link] [versi_terpasang]
API="https://app-update-api.r3xbasedevs.workers.dev/check"
PKG="${1:-com.example.app}"  # package id atau link Play Store
CURRENT="${2:-1.0.0}"        # versi yang terpasang
SINCE=""                     # opsional: timestamp update (detik/ms), untuk app tanpa nomor versi

args=(--get --data-urlencode "pkg=$PKG" --data-urlencode "version=$CURRENT" --data-urlencode "format=text")
[ -n "$SINCE" ] && args+=(--data-urlencode "since=$SINCE")

line=$(curl -sS --max-time 15 "${args[@]}" "$API") || { echo "Cek update gagal: request gagal"; exit 1; }
# Format balasan: STATUS|versi_terbaru|updated_ms|tanggal_WIB   (atau ERROR|KODE)
IFS='|' read -r status latest updated_ms updated_text <<< "$line"

case "$status" in
  ERROR)      echo "Cek update gagal: $latest"; exit 1 ;;
  UPDATE)     echo "Ada update! Terpasang: $CURRENT, terbaru: $latest"; echo "Update terakhir: $updated_text" ;;
  LATEST)     echo "Sudah versi terbaru ($latest)" ;;
  NO_VERSION) echo "Play Store tidak menampilkan nomor versi untuk app ini."; echo "Update terakhir: $updated_text"; echo "Isi SINCE untuk deteksi lewat tanggal update." ;;
  *)          echo "Versi tidak bisa dibandingkan. Terbaru di Play Store: $latest"; echo "Update terakhir: $updated_text" ;;
esac
