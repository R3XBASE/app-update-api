// C#, .NET 6+ (top-level statements): cek update aplikasi lewat app-update-api
// Pakai: dotnet new console -o cek, ganti isi Program.cs dengan file ini, lalu: dotnet run -- [package_atau_link] [versi_terpasang]
using System.Text.Json;

const string Api = "https://app-update-api.r3xbasedevs.workers.dev/check";
const string DefaultPkg = "com.example.app"; // package id atau link Play Store
const string DefaultVersion = "1.0.0";       // versi yang terpasang
string? since = null;                        // opsional: timestamp update (detik/ms)

var pkg = args.Length > 0 ? args[0] : DefaultPkg;
var current = args.Length > 1 ? args[1] : DefaultVersion;

static string Str(JsonElement e, string key) =>
    e.TryGetProperty(key, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString()! : "-";

using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(15) };
var url = $"{Api}?pkg={Uri.EscapeDataString(pkg)}&version={Uri.EscapeDataString(current)}";
if (since is not null) url += $"&since={Uri.EscapeDataString(since)}";

string body;
try
{
    body = await (await http.GetAsync(url)).Content.ReadAsStringAsync(); // 4xx/5xx tetap berisi JSON error
}
catch (Exception e)
{
    Console.WriteLine($"Cek update gagal: {e.Message}");
    return 1;
}

JsonDocument doc;
try { doc = JsonDocument.Parse(body); }
catch (JsonException) { Console.WriteLine("Cek update gagal: BAD_RESPONSE"); return 1; }

using (doc)
{
    var res = doc.RootElement;
    if (!(res.TryGetProperty("ok", out var ok) && ok.ValueKind == JsonValueKind.True))
    {
        Console.WriteLine($"Cek update gagal: {Str(res, "error")}");
        return 1;
    }
    var latest = Str(res, "latest");
    var tgl = $"Update terakhir: {Str(res, "updated_text")}";
    switch (Str(res, "status"))
    {
        case "UPDATE": Console.WriteLine($"Ada update! Terpasang: {current}, terbaru: {latest}\n{tgl}"); break;
        case "LATEST": Console.WriteLine($"Sudah versi terbaru ({latest})"); break;
        case "NO_VERSION": Console.WriteLine($"Play Store tidak menampilkan nomor versi untuk app ini.\n{tgl}\nIsi since untuk deteksi lewat tanggal update."); break;
        default: Console.WriteLine($"Versi tidak bisa dibandingkan. Terbaru di Play Store: {latest}\n{tgl}"); break;
    }
}
return 0;
