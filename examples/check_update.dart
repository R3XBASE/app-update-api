// Dart 3+ (CLI atau Flutter mobile/desktop, dart:io): cek update aplikasi lewat app-update-api
// Pakai: dart run check_update.dart [package_atau_link] [versi_terpasang]
// Flutter Web: pakai package:http, karena dart:io tidak tersedia di browser.
import 'dart:convert';
import 'dart:io';

const api = 'https://app-update-api.r3xbasedevs.workers.dev/check';
const defaultPkg = 'com.example.app'; // package id atau link Play Store
const defaultVersion = '1.0.0';       // versi yang terpasang
final String? since = null;           // opsional: timestamp update (detik/ms)

Future<Map<String, dynamic>> checkUpdate(String pkg, String current) async {
  final uri = Uri.parse(api).replace(queryParameters: {
    'pkg': pkg,
    'version': current,
    if (since != null) 'since': since!,
  });
  final client = HttpClient()..connectionTimeout = const Duration(seconds: 15);
  try {
    final res = await (await client.getUrl(uri)).close();
    final body = await res.transform(utf8.decoder).join(); // 4xx/5xx tetap berisi JSON error
    return jsonDecode(body) as Map<String, dynamic>;
  } catch (e) {
    return {'ok': false, 'error': 'REQUEST_FAILED: $e'};
  } finally {
    client.close();
  }
}

Future<void> main(List<String> args) async {
  final pkg = args.isNotEmpty ? args[0] : defaultPkg;
  final current = args.length > 1 ? args[1] : defaultVersion;

  final res = await checkUpdate(pkg, current);
  if (res['ok'] != true) {
    print('Cek update gagal: ${res['error']}');
    exit(1);
  }
  final latest = res['latest'] ?? '-';
  final tgl = 'Update terakhir: ${res['updated_text'] ?? '-'}';
  switch (res['status']) {
    case 'UPDATE':
      print('Ada update! Terpasang: $current, terbaru: $latest\n$tgl');
    case 'LATEST':
      print('Sudah versi terbaru ($latest)');
    case 'NO_VERSION':
      print('Play Store tidak menampilkan nomor versi untuk app ini.\n$tgl\nIsi since untuk deteksi lewat tanggal update.');
    default:
      print('Versi tidak bisa dibandingkan. Terbaru di Play Store: $latest\n$tgl');
  }
}
