#!/bin/bash
# Automated Setup & .bin Builder for Antigravity Watch (Huawei Watch Fit 4 + iPhone HuaSideload)
set -euo pipefail

REPO="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="$REPO/watch-apps/antigravity"
CFG="$APP_DIR/entry/src/main/config.json"
SIGN_DIR="$REPO/signing"

# Auto-detect OpenHarmony SDK (API 9, 10, 11, ...) containing ace-loader + haptobin_tool
detect_sdk() {
  if [ -n "${OHOS_SDK:-}" ] && [ -d "$OHOS_SDK/js/build-tools/ace-loader" ]; then
    echo "$OHOS_SDK"
    return 0
  fi
  local candidate
  for candidate in \
    "$HOME/Library/Huawei/Sdk/openharmony/9" \
    "$HOME/Library/Huawei/Sdk/openharmony/10" \
    "$HOME/Library/Huawei/Sdk/openharmony/11" \
    "$HOME/Library/OpenHarmony/Sdk/9" \
    "$HOME/Library/OpenHarmony/Sdk/10" \
    "$HOME/Library/OpenHarmony/Sdk/11" \
    "$HOME/Library/Huawei/Sdk/openharmony/"* \
    "$HOME/Library/OpenHarmony/Sdk/"* \
    "/Applications/DevEco-Studio.app/Contents/sdk/default/openharmony"
  do
    if [ -d "$candidate/js/build-tools/ace-loader" ] && [ -f "$candidate/js/build-tools/binary-tools/haptobin_tool.jar" ]; then
      echo "$candidate"
      return 0
    fi
  done
  return 1
}

SDK="$(detect_sdk || true)"

echo "============================================================"
echo "  Antigravity Watch Fit 4 — Automated .bin Builder"
echo "============================================================"

# 1. Check prerequisites
if [ -z "$SDK" ]; then
  echo ""
  echo "[!] OpenHarmony SDK (API 9 atau API 10) dengan ace-loader + haptobin_tool belum ditemukan."
  echo "    Di DevEco Studio -> Settings -> OpenHarmony SDK:"
  echo "    Pilih API 10 (atau API 9), centang 'js' dan 'toolchains', lalu klik Apply."
  echo "    Atau jalankan ulang dengan: OHOS_SDK=/path/ke/sdk/10 ./setup-antigravity.sh"
  exit 1
fi
echo "[✓] Menggunakan OpenHarmony SDK: $SDK"

# Auto-detect Java (prefer working system java, fallback to DevEco Studio's bundled JBR)
if ! java -version >/dev/null 2>&1; then
  for jbr_bin in \
    "/Applications/DevEco-Studio.app/Contents/jbr/Contents/Home/bin" \
    "/opt/homebrew/opt/openjdk@17/bin" \
    "/usr/local/opt/openjdk@17/bin"
  do
    if [ -x "$jbr_bin/java" ]; then
      export PATH="$jbr_bin:$PATH"
      break
    fi
  done
fi

if ! java -version >/dev/null 2>&1; then
  echo "[!] Java belum terpasang. Install cepat dengan: brew install openjdk@17"
  exit 1
fi
echo "[✓] Menggunakan Java: $(command -v java)"

# Auto-detect Node (fallback to DevEco Studio's bundled node if NODE16 unset)
if [ -z "${NODE16:-}" ] && [ -x "/Applications/DevEco-Studio.app/Contents/tools/node/bin/node" ]; then
  export NODE16="/Applications/DevEco-Studio.app/Contents/tools/node/bin/node"
fi

command -v python3 >/dev/null 2>&1 || { echo "[!] Python 3 belum terpasang."; exit 1; }

# 2. Configure bundleName
CURRENT_BUNDLE=$(python3 -c "import json; print(json.load(open('$CFG'))['app']['bundleName'])")
if [[ "$CURRENT_BUNDLE" != *.* ]]; then
  CURRENT_BUNDLE="com.aldilaputra.antigravity"
fi
echo ""
read -rp "Masukkan Package/Bundle Name dari AppGallery Connect (format com.nama.app) [$CURRENT_BUNDLE]: " INPUT_BUNDLE
BUNDLE="${INPUT_BUNDLE:-$CURRENT_BUNDLE}"

while [[ "$BUNDLE" != *.* ]]; do
  echo "[!] Package Name harus memakai format domain terbalik dengan titik, contoh: com.aldilaputra.antigravity"
  read -rp "Masukkan Package/Bundle Name [$CURRENT_BUNDLE]: " INPUT_BUNDLE
  BUNDLE="${INPUT_BUNDLE:-$CURRENT_BUNDLE}"
done

if [ "$BUNDLE" != "$(python3 -c "import json; print(json.load(open('$CFG'))['app']['bundleName'])")" ]; then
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
  read -rsp "Buat password keystore (minimal 6 karakter, ketik lalu Enter — huruf tidak tampil): " KEY_PWD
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
OHOS_SDK="$SDK" "$REPO/tools/build-watch-app.sh" "$APP_DIR"

echo ""
echo "[✓] BERHASIL! File siap install ada di:"
echo "    $REPO/WatchApps/Antigravity.bin"
echo "    Salin file ini ke iPhone -> Files -> On My iPhone -> HuaSideload, lalu install dari tab Install."
