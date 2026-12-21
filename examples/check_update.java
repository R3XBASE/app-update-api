// Java 11+ (HttpClient bawaan)
// Pakai: java check_update.java [package_atau_link] [versi_terpasang]
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

class CheckUpdate {
    static final String API = "https://app-update-api.r3xbasedevs.workers.dev/check";
    static final String DEFAULT_PKG = "com.example.app"; // package id atau link Play Store
    static final String DEFAULT_VERSION = "1.0.0";       // versi yang terpasang
    static final String SINCE = null;                    // opsional: timestamp update (detik/ms)

    static String enc(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }

    public static void main(String[] args) throws Exception {
        String pkg = args.length > 0 ? args[0] : DEFAULT_PKG;
        String current = args.length > 1 ? args[1] : DEFAULT_VERSION;

        String url = API + "?format=text&pkg=" + enc(pkg) + "&version=" + enc(current);
        if (SINCE != null) url += "&since=" + enc(SINCE);

        HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build();
        HttpRequest req = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(15)).GET().build();
        String line;
        try {
            line = http.send(req, HttpResponse.BodyHandlers.ofString()).body().trim();
        } catch (Exception e) {
            System.out.println("Cek update gagal: " + e.getMessage());
            System.exit(1);
            return;
        }

        // Format balasan: STATUS|versi_terbaru|updated_ms|tanggal_WIB   (atau ERROR|KODE)
        String[] f = line.split("\\|", -1);
        String status = f[0];
        String latest = f.length > 1 ? f[1] : "-";
        String tgl = "Update terakhir: " + (f.length > 3 ? f[3] : "-");
        switch (status) {
            case "ERROR" -> {
                System.out.println("Cek update gagal: " + latest);
                System.exit(1);
            }
            case "UPDATE" -> System.out.println("Ada update! Terpasang: " + current + ", terbaru: " + latest + "\n" + tgl);
            case "LATEST" -> System.out.println("Sudah versi terbaru (" + latest + ")");
            case "NO_VERSION" -> System.out.println("Play Store tidak menampilkan nomor versi untuk app ini.\n" + tgl + "\nIsi SINCE untuk deteksi lewat tanggal update.");
            default -> System.out.println("Versi tidak bisa dibandingkan. Terbaru di Play Store: " + latest + "\n" + tgl);
        }
    }
}
