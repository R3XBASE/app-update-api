# Python 3.8+, tanpa library tambahan: cek update aplikasi lewat app-update-api
# Pakai: python check_update.py [package_atau_link] [versi_terpasang]
import json
import sys
import urllib.error
import urllib.parse
import urllib.request

API = "https://app-update-api.r3xbasedevs.workers.dev/check"
DEFAULT_PKG = "com.example.app"  # package id atau link Play Store
DEFAULT_VERSION = "1.0.0"        # versi yang terpasang
SINCE = None                     # opsional: timestamp update (detik/ms), untuk app tanpa nomor versi


def check_update(pkg, current, since=None):
    params = {"pkg": pkg, "version": current}
    if since:
        params["since"] = since
    req = urllib.request.Request(
        API + "?" + urllib.parse.urlencode(params),
        headers={"user-agent": "app-update-client"},
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return json.load(resp)
    except urllib.error.HTTPError as e:  # 4xx/5xx tetap berisi JSON error dari API
        try:
            return json.load(e)
        except ValueError:
            return {"ok": False, "error": f"HTTP_{e.code}"}
    except (urllib.error.URLError, TimeoutError) as e:
        return {"ok": False, "error": f"REQUEST_FAILED: {e}"}


def main(argv):
    pkg = argv[1] if len(argv) > 1 else DEFAULT_PKG
    current = argv[2] if len(argv) > 2 else DEFAULT_VERSION
    res = check_update(pkg, current, SINCE)
    if not res.get("ok"):
        print("Cek update gagal:", res.get("error"))
        return 1
    tgl = f"Update terakhir: {res.get('updated_text')}"
    status = res["status"]
    if status == "UPDATE":
        print(f"Ada update! Terpasang: {current}, terbaru: {res['latest']}\n{tgl}")
    elif status == "LATEST":
        print(f"Sudah versi terbaru ({res['latest']})")
    elif status == "NO_VERSION":
        print(f"Play Store tidak menampilkan nomor versi untuk app ini.\n{tgl}\nIsi SINCE untuk deteksi lewat tanggal update.")
    else:
        print(f"Versi tidak bisa dibandingkan. Terbaru di Play Store: {res['latest']}\n{tgl}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
