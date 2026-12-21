-- Lua, GameGuardian: cek update aplikasi lewat app-update-api
-- Ubah PKG dan CURRENT di bawah ini sesuai aplikasi yang ingin dicek.
local API = "https://app-update-api.r3xbasedevs.workers.dev/check"
local PKG = "com.example.app" -- package id atau link Play Store
local CURRENT = "1.0.0"       -- versi yang terpasang
local SINCE = nil             -- opsional: timestamp update (detik/ms), untuk app tanpa nomor versi

local function urlencode(s)
  return (tostring(s):gsub("[^%w%-_%.~]", function(c)
    return string.format("%%%02X", string.byte(c))
  end))
end

local function check_update(pkg, current)
  local url = API .. "?format=text&pkg=" .. urlencode(pkg) .. "&version=" .. urlencode(current)
  if SINCE then url = url .. "&since=" .. urlencode(SINCE) end
  local r = gg.makeRequest(url)
  if not r or not r.content then
    return nil, "request gagal (code " .. tostring(r and r.code) .. ")"
  end
  local f = {}
  for part in string.gmatch(r.content, "[^|\r\n]+") do f[#f + 1] = part end
  if f[1] == "ERROR" then return nil, f[2] or "error" end
  if r.code ~= 200 then return nil, "HTTP " .. tostring(r.code) end
  return { status = f[1], latest = f[2], updated_text = f[4] }
end

local res, err = check_update(PKG, CURRENT)
if not res then
  gg.alert("Cek update gagal:\n" .. tostring(err))
else
  local tgl = "\nUpdate terakhir: " .. tostring(res.updated_text)
  if res.status == "UPDATE" then
    gg.alert("Ada update!\nTerpasang: " .. CURRENT .. "\nTerbaru: " .. tostring(res.latest) .. tgl)
  elseif res.status == "LATEST" then
    gg.toast("Sudah versi terbaru (" .. tostring(res.latest) .. ")")
  elseif res.status == "NO_VERSION" then
    gg.alert("Play Store tidak menampilkan nomor versi untuk app ini." .. tgl .. "\nIsi SINCE untuk deteksi lewat tanggal update.")
  else
    gg.alert("Versi tidak bisa dibandingkan.\nTerbaru di Play Store: " .. tostring(res.latest) .. tgl)
  end
end
