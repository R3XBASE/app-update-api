// Kotlin, Android (atau JVM): cek update aplikasi lewat app-update-api
// Android: tambahkan <uses-permission android:name="android.permission.INTERNET" /> di manifest
// dan panggil checkUpdate dari thread background / coroutine (Dispatchers.IO), bukan main thread.
// JVM biasa: tambahkan dependensi org.json dan jalankan main() dengan argumen [package] [versi].
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import org.json.JSONObject

const val API = "https://app-update-api.r3xbasedevs.workers.dev/check"
const val DEFAULT_PKG = "com.example.app" // package id atau link Play Store
const val DEFAULT_VERSION = "1.0.0"       // versi yang terpasang
val SINCE: String? = null                 // opsional: timestamp update (detik/ms)

fun enc(s: String): String = URLEncoder.encode(s, "UTF-8")

fun checkUpdate(pkg: String, current: String, since: String? = null): JSONObject {
    var url = "$API?pkg=${enc(pkg)}&version=${enc(current)}"
    if (since != null) url += "&since=${enc(since)}"
    val conn = URL(url).openConnection() as HttpURLConnection
    conn.connectTimeout = 15000
    conn.readTimeout = 15000
    return try {
        val code = conn.responseCode
        val stream = if (code in 200..299) conn.inputStream else conn.errorStream
        if (stream == null) {
            JSONObject().put("ok", false).put("error", "HTTP_$code")
        } else {
            JSONObject(stream.bufferedReader().use { it.readText() }) // 4xx/5xx tetap berisi JSON error
        }
    } catch (e: Exception) {
        JSONObject().put("ok", false).put("error", "REQUEST_FAILED: ${e.message}")
    } finally {
        conn.disconnect()
    }
}

fun describe(res: JSONObject, current: String): String {
    if (!res.optBoolean("ok")) return "Cek update gagal: ${res.optString("error")}"
    val latest = res.optString("latest", "-")
    val tgl = "Update terakhir: ${res.optString("updated_text", "-")}"
    return when (res.optString("status")) {
        "UPDATE" -> "Ada update! Terpasang: $current, terbaru: $latest\n$tgl"
        "LATEST" -> "Sudah versi terbaru ($latest)"
        "NO_VERSION" -> "Play Store tidak menampilkan nomor versi untuk app ini.\n$tgl\nIsi SINCE untuk deteksi lewat tanggal update."
        else -> "Versi tidak bisa dibandingkan. Terbaru di Play Store: $latest\n$tgl"
    }
}

fun main(args: Array<String>) {
    val pkg = args.getOrNull(0) ?: DEFAULT_PKG
    val current = args.getOrNull(1) ?: DEFAULT_VERSION
    println(describe(checkUpdate(pkg, current, SINCE), current))
}
