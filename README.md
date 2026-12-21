# app-update-api

Cloudflare Worker yang membaca halaman Play Store dan membandingkan versi app.
Worker juga melayani UI statis (`worker/public`); UI yang sama bisa di-deploy ke Cloudflare Pages.

    GET /check?pkg=<package|link>&version=<x>[&since=<ts>][&format=text]

## Lokal
    npm test          # tes tanpa dependensi
    npm run dev       # wrangler dev (Worker + UI)

## Setup GitHub (sekali saja)
Repo -> Settings -> Secrets and variables -> Actions:

| Jenis | Nama | Isi |
|---|---|---|
| Secret | `CLOUDFLARE_API_TOKEN` | Token dengan izin Workers Scripts:Edit dan Cloudflare Pages:Edit |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | Account ID dari dashboard Cloudflare |
| Variable (opsional) | `WORKER_URL` | URL Worker, mis. `https://app-update-api.<subdomain>.workers.dev`, dipakai UI di Pages |
| Variable (opsional) | `CF_PAGES_PROJECT` | Nama project Pages (default `app-update-api`) |

Push ke `main` menjalankan: test -> deploy Worker -> deploy Pages. Pull request hanya menjalankan test.

## Push lewat Termux
    pkg update && pkg install -y git unzip openssh
    termux-setup-storage                       # izinkan akses storage
    cd ~ && unzip /sdcard/Download/app-update-api.zip -d app-update-api
    cd app-update-api

    git config --global user.name  "NAMA_KAMU"
    git config --global user.email "EMAIL_GITHUB_KAMU"
    git init -b main
    git add -A
    git commit -m "Initial commit"
    git remote add origin https://github.com/USERNAME/app-update-api.git
    git push -u origin main

Saat diminta password, isi **Personal Access Token** GitHub (bukan password akun):
Settings -> Developer settings -> Personal access tokens -> scope `repo` dan `workflow`
(scope `workflow` wajib karena repo berisi `.github/workflows`).
Buat repo kosong `app-update-api` di GitHub dulu (tanpa README/LICENSE) agar push pertama tidak konflik.
