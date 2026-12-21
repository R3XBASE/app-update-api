// Go 1.18+, library standar saja: cek update aplikasi lewat app-update-api
// Pakai: go run check_update.go [package_atau_link] [versi_terpasang]
package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"time"
)

const (
	api            = "https://app-update-api.r3xbasedevs.workers.dev/check"
	defaultPkg     = "com.example.app" // package id atau link Play Store
	defaultVersion = "1.0.0"           // versi yang terpasang
	since          = ""                // opsional: timestamp update (detik/ms)
)

type result struct {
	OK          bool    `json:"ok"`
	Error       string  `json:"error"`
	Status      string  `json:"status"`
	Latest      *string `json:"latest"`
	UpdatedText *string `json:"updated_text"`
}

func str(p *string) string {
	if p == nil {
		return "-"
	}
	return *p
}

func arg(i int, def string) string {
	if len(os.Args) > i {
		return os.Args[i]
	}
	return def
}

func checkUpdate(pkg, current string) (*result, error) {
	q := url.Values{"pkg": {pkg}, "version": {current}}
	if since != "" {
		q.Set("since", since)
	}
	client := &http.Client{Timeout: 15 * time.Second}
	resp, err := client.Get(api + "?" + q.Encode())
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body) // 4xx/5xx tetap berisi JSON error dari API
	if err != nil {
		return nil, err
	}
	var res result
	if err := json.Unmarshal(body, &res); err != nil {
		return nil, fmt.Errorf("BAD_RESPONSE (HTTP %d)", resp.StatusCode)
	}
	return &res, nil
}

func main() {
	pkg := arg(1, defaultPkg)
	current := arg(2, defaultVersion)

	res, err := checkUpdate(pkg, current)
	if err != nil {
		fmt.Println("Cek update gagal:", err)
		os.Exit(1)
	}
	if !res.OK {
		fmt.Println("Cek update gagal:", res.Error)
		os.Exit(1)
	}
	tgl := "Update terakhir: " + str(res.UpdatedText)
	switch res.Status {
	case "UPDATE":
		fmt.Printf("Ada update! Terpasang: %s, terbaru: %s\n%s\n", current, str(res.Latest), tgl)
	case "LATEST":
		fmt.Printf("Sudah versi terbaru (%s)\n", str(res.Latest))
	case "NO_VERSION":
		fmt.Printf("Play Store tidak menampilkan nomor versi untuk app ini.\n%s\nIsi since untuk deteksi lewat tanggal update.\n", tgl)
	default:
		fmt.Printf("Versi tidak bisa dibandingkan. Terbaru di Play Store: %s\n%s\n", str(res.Latest), tgl)
	}
}
