#!/bin/bash
# Automated Setup & .bin Builder for Antigravity Watch (Huawei Watch Fit 4 + iPhone HuaSideload)
set -euo pipefail

REPO="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$REPO/watch-apps/antigravity"
CFG="$APP_DIR/entry/src/main/config.json"
SIGN_DIR="$REPO/signing"
SDK="${OHOS_SDK:-$HOME/Library/Huawei/Sdk/openharmony/9}"

echo "============================================================"
echo "  Antigravity Watch Fit 4 — Automated .bin Builder"
echo "============================================================"

# 1. Check prerequisites
if [ ! -d "$SDK/js/build-tools/ace-loader" ]; then
  echo ""
  echo "[!] OpenHarmony SDK API 9 belum ditemukan di: $SDK"
  echo "    Install lewat DevEco Studio -> Settings -> OpenHarmony SDK -> API 9"
  echo "    Atau jalankan ulang dengan: OHOS_SDK=/path/to/openharmony/9 ./setup-antigravity.sh"
  exit 1
fi

command -v java >/dev/null 2>&1 || { echo "[!] Java belum terpasang."; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo "[!] Python 3 belum terpasang."; exit 1; }

# 2. Configure bundleName
CURRENT_BUNDLE=$(python3 -c "import json; print(json.load(open('$CFG'))['app']['bundleName'])")
echo ""
read -rp "Masukkan Package/Bundle Name dari AppGallery Connect [$CURRENT_BUNDLE]: " INPUT_BUNDLE
BUNDLE="${INPUT_BUNDLE:-$CURRENT_BUNDLE}"

if [ "$BUNDLE" != "$CURRENT_BUNDLE" ]; then
  python3 - "$CFG" "$BUNDLE" <<'EOF'
import json, sys
path, bundle = sys.argv[1], sys.argv[2]
data = json.load(open(path, encoding="utf-8"))
data["app"]["bundleName"] = bundle
json.dump(data, open(path, "w", encoding="utf-8"), indent=2)
EOF
  echo "[✓] bundleName di config.json diperbarui ke: $BUNDLE"
fi

# 3. Generate signing keystore & CSR automatically if missing
mkdir -p "$SIGN_DIR/profiles"
if [ ! -f "$SIGN_DIR/mykey.p12" ]; then
  echo ""
  echo "[*] Membuat kunci signing baru (mykey.p12 + mykey.csr)..."
  read -rsp "Buat password keystore (minimal 6 karakter): " KEY_PWD
  echo ""
  echo -n "$KEY_PWD" > "$SIGN_DIR/password.txt"
  chmod 600 "$SIGN_DIR/password.txt"

  java -jar "$SDK/toolchains/lib/hap-sign-tool.jar" generate-keypair \
    -keyAlias mykey -keyAlg ECC -keySize NIST-P-256 \
    -keystoreFile "$SIGN_DIR/mykey.p12" -keyPwd "$KEY_PWD" -keystorePwd "$KEY_PWD"

  java -jar "$SDK/toolchains/lib/hap-sign-tool.jar" generate-csr \
    -keyAlias mykey -keyPwd "$KEY_PWD" -keystoreFile "$SIGN_DIR/mykey.p12" -keystorePwd "$KEY_PWD" \
    -subject "C=ID,O=AntigravityUser,OU=WatchFit4,CN=mykey" -signAlg SHA256withECDSA \
    -outFile "$SIGN_DIR/mykey.csr"

  echo "[✓] Selesai! File CSR tersimpan di: $SIGN_DIR/mykey.csr"
fi

# 4. Verify Huawei AppGallery Connect cert & profile
PROFILE_PATH="$SIGN_DIR/profiles/${BUNDLE}.p7b"
CERT_PATH="$SIGN_DIR/mykey-debug.cer"

if [ ! -f "$CERT_PATH" ] || [ ! -f "$PROFILE_PATH" ]; then
  echo ""
  echo "------------------------------------------------------------"
  echo "[!] Langkah manual sekali saja di Huawei AppGallery Connect:"
  echo "    1. Upload CSR ($SIGN_DIR/mykey.csr) -> unduh Debug Cert -> simpan ke:"
  echo "       $CERT_PATH"
  echo "    2. Daftarkan Device (Sports watch) dengan Developer UDID Watch Fit 4 Anda."
  echo "    3. Buat Debug Profile untuk '$BUNDLE' -> simpan ke:"
  echo "       $PROFILE_PATH"
  echo "------------------------------------------------------------"
  echo "Setelah kedua file tersebut ada, jalankan lagi: ./setup-antigravity.sh"
  exit 0
fi

# 5. Build & Sign into WatchApps/Antigravity.bin
echo ""
echo "[*] Mem-build dan menandatangani Antigravity.bin..."
"$REPO/tools/build-watch-app.sh" "$APP_DIR"

echo ""
echo "[✓] BERHASIL! File siap install ada di:"
echo "    $REPO/WatchApps/Antigravity.bin"
echo "    Salin file ini ke iPhone -> Files -> On My iPhone -> HuaSideload, lalu install dari tab Install."
