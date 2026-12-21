# app-update-api

Cloudflare Worker yang membaca halaman Play Store dan membandingkan versi app.
Worker juga melayani UI statis (`worker/public`); UI yang sama bisa di-deploy ke Cloudflare Pages.

    GET /check?pkg=<package|link>&version=<x>[&since=<ts>][&format=text]

## Contoh klien (siap salin)
Disajikan langsung oleh Worker, URL API terisi otomatis sesuai domain yang diakses:

    GET /example              daftar bahasa (JSON)
    GET /example/<bahasa>     kode siap salin (text/plain)
    GET /example/<bahasa>?pkg=<package|link>&version=<versi>   package dan versi ikut terisi di kode
    /examples.html            halaman dengan tombol Salin

Bahasa: `lua` (GameGuardian), `python`, `javascript`, `bash`, `powershell`, `php`, `java`, `kotlin`, `csharp`, `go`, `dart`.

    curl "https://app-update-api.r3xbasedevs.workers.dev/example/python?pkg=com.whatsapp&version=2.24.1" > cek.py && python3 cek.py

Tanpa `pkg`/`version`, kode memakai default generik (`com.example.app` / `1.0.0`). Script CLI
(Python, Node, Bash, PowerShell, PHP, Java, C#, Go, Dart, Kotlin JVM) juga menerima keduanya sebagai argumen:

    python3 cek.py com.whatsapp 2.24.1

`pkg` yang tidak valid atau `version` yang berisi karakter di luar `A-Z a-z 0-9 . _ + -` ditolak dengan 400,
supaya tidak bisa menyisipkan kode ke contoh yang dihasilkan.

Sumber ada di `examples/check_update.*`. Setelah mengubah file di sana jalankan `npm run examples`
(membangkitkan `worker/src/examples_data.js`); `npm test` gagal kalau file itu belum diperbarui.

## Lokal
    npm test          # tes tanpa dependensi
    npm run dev       # wrangler dev (Worker + UI)

## Setup GitHub (sekali saja)
Repo -> Settings -> Secrets and variables -> Actions:

| Jenis | Nama | Isi |
|---|---|---|
| Secret | `CLOUDFLARE_API_TOKEN` | Token dengan izin Workers Scripts:Edit dan Cloudflare Pages:Edit |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | Account ID dari dashboard Cloudflare |
| Variable (opsional) | `WORKER_URL` | URL Worker untuk UI di Pages (default di `worker/public/config.js`: `https://app-update-api.r3xbasedevs.workers.dev`) |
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
