# Antigravity Companion — Huawei Watch Fit 4 (HarmonyOS Lite Wearable)

Aplikasi smartwatch **HarmonyOS Lite Wearable (JS / HML / CSS)** yang dirancang khusus untuk layar **Huawei Watch Fit 4** (`408 × 480 px`, AMOLED 1.82") agar dapat memantau sesi **Google Antigravity**, menyetujui/menolak permintaan izin (*approvals*), memantau *active tasks & subagents*, dan mengirim *quick prompts* langsung dari pergelangan tangan.

## Arsitektur Koneksi

Huawei Watch Fit 4 menjalankan **HarmonyOS Lite Wearable** (tanpa akses HTTP `fetch` langsung di luar wilayah Tiongkok). Oleh karena itu, koneksi ke Antigravity menggunakan jalur resmi **Huawei Wear Engine (Bluetooth P2P)**:

```text
Huawei Watch Fit 4 (Lite Wearable JS)
        ⇅  Bluetooth P2P (Huawei Wear Engine SDK)
Aplikasi Companion di HP (Android / iOS)
        ⇅  HTTPS / Local Bridge API
Antigravity Bridge Server (bridge-server/server.js)
        ⇅  Antigravity SDK / `agy` CLI
Google Antigravity Agent
```

## Struktur Proyek

```text
antigravity-watch-fit4/
├── entry/src/main/
│   ├── config.json                              # Manifest Lite Wearable (408x480 + Wear Engine metadata)
│   └── js/default/
│       ├── app.js                               # Lifecycle & global state
│       ├── common/
│       │   ├── protocol.js                      # Skema paket JSON P2P (< 1 KB)
│       │   ├── wearengine_bridge.js             # Wrapper Huawei Wear Engine P2pClient + fallback preview
│       │   └── haptic.js                        # Umpan balik getar (@system.vibrator)
│       └── pages/
│           ├── index/                           # Dashboard utama (status agent, badge approval & task)
│           ├── approvals/                       # Setujui / Tolak command dari Antigravity
│           ├── tasks/                           # Daftar task & subagent aktif + progress bar
│           ├── prompts/                         # Quick prompts sekali ketuk
│           └── settings/                        # Status bridge, Test Ping, toggle getar
└── bridge-server/
    ├── package.json
    └── server.js                                # Server bridge Node.js lokal
```

## Cara Build & Install ke Huawei Watch Fit 4

1. **Buka di DevEco Studio**:
   - Buat proyek baru bertipe **Lite Wearable (JS)** di Huawei DevEco Studio, lalu salin folder `entry/src/main/` ini ke proyek tersebut.
   - Unduh **Wear Engine Lite Wearable JS SDK** (`wearengine.js`) dari Huawei Developer Portal dan letakkan di `entry/src/main/js/default/common/sdk/wearengine.js`.
   - Perbarui `wearEnginePeerPkgName` dan `wearEnginePeerFingerPrint` di `entry/src/main/config.json` sesuai aplikasi companion Android Anda.
2. **Signing & Debug Profile**:
   - Daftar akun **Huawei Developer**, ambil **UDID** Huawei Watch Fit 4 melalui **DevEco Assistant**, lalu buat *debug certificate* & *profile* di AppGallery Connect.
3. **Install ke Jam**:
   - Build file `.hap` bertanda tangan (*signed debug HAP*) di DevEco Studio.
   - Salin `.hap` ke folder `haps` di penyimpanan HP Anda, lalu pasang ke Watch Fit 4 melalui **DevEco Assistant**.
4. **Jalankan Bridge Server Lokal (Opsional)**:
   ```bash
   cd bridge-server
   BRIDGE_TOKEN=rahasia-anda node server.js
   ```

## Catatan Khusus Pengguna iPhone (iOS)

Secara resmi, **Huawei Wear Engine SDK** dan **DevEco Assistant** hanya tersedia untuk Android/HarmonyOS — aplikasi **Huawei Health di iPhone** tidak menyediakan menu *AppGallery* maupun instalasi aplikasi kustom (`.hap`/`.bin`) ke Huawei Watch Fit 4.

Untuk pengguna iPhone, tersedia dua alternatif:

1. **Sideload & JSON P2P Langsung dari iPhone (via HuaSideload)**:
   - Gunakan proyek open-source [burak4arslan/huawei-watch-sideload-ios](https://github.com/burak4arslan/huawei-watch-sideload-ios) yang berkomunikasi langsung dengan Huawei Watch Fit 4 melalui Bluetooth LE.
   - Mendukung pembacaan **Developer UDID** Watch Fit 4, instalasi aplikasi Lite Wearable JS (`.bin` bertanda tangan *debug profile* Huawei), serta kanal **JSON messaging (Wear Engine P2P)** langsung ke iPhone.
   - Memerlukan Apple ID (gratis, diperbarui tiap 7 hari via SideStore/AltStore/Xcode) dan akun Huawei Developer untuk *signing* `.bin`.
2. **Jalur Ringkas Tanpa Sideload (Notifikasi Push)**:
   - Hubungkan `bridge-server/server.js` ke layanan push iPhone (misalnya Telegram Bot / Pushover / ntfy).
   - Aktifkan penerusan notifikasi aplikasi tersebut di **Huawei Health (iOS)** agar status Antigravity dan permintaan approval langsung muncul di layar Watch Fit 4 (satu arah; tombol aksi dilakukan dari iPhone).

