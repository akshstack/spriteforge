#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
OUT_DIR="$ROOT_DIR/dist-builds"
SDK_DIR="$HOME/.spriteforge-sdk"
mkdir -p "$OUT_DIR"

MODE="${1:-all}"
echo "=== SpriteForge Studio: One-Time Setup & Build ($MODE) ==="

OS="$(uname -s)"

build_desktop() {
  echo ""
  echo "--- [Desktop] Setting up & building Tauri app ---"
  "$ROOT_DIR/desktop/install-and-build.sh"
  find "$ROOT_DIR/desktop/src-tauri/target/release/bundle" -maxdepth 3 -type f \( -name "*.AppImage" -o -name "*.deb" -o -name "*.dmg" \) -exec cp -f {} "$OUT_DIR/" \; 2>/dev/null || true
}

build_apk() {
  echo ""
  echo "--- [Android] Setting up JDK 17, Android SDK & Gradle 8.7 ---"
  if ! command -v java >/dev/null 2>&1; then
    if [ "$OS" = "Linux" ] && command -v apt-get >/dev/null 2>&1; then
      sudo apt-get update && sudo apt-get install -y openjdk-17-jdk unzip curl
    elif [ "$OS" = "Linux" ] && command -v dnf >/dev/null 2>&1; then
      sudo dnf install -y java-17-openjdk-devel unzip curl
    elif [ "$OS" = "Linux" ] && command -v pacman >/dev/null 2>&1; then
      sudo pacman -S --needed --noconfirm jdk17-openjdk unzip curl
    elif [ "$OS" = "Darwin" ] && command -v brew >/dev/null 2>&1; then
      brew install openjdk@17
    fi
  fi

  mkdir -p "$SDK_DIR/cmdline-tools" "$SDK_DIR/gradle"
  if [ ! -x "$SDK_DIR/cmdline-tools/latest/bin/sdkmanager" ]; then
    echo "Downloading Android Command Line Tools..."
    if [ "$OS" = "Darwin" ]; then
      URL="https://dl.google.com/android/repository/commandlinetools-mac-11076708_latest.zip"
    else
      URL="https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"
    fi
    curl -L "$URL" -o /tmp/sf-cmdline.zip
    unzip -q -o /tmp/sf-cmdline.zip -d /tmp/sf-cmdline
    rm -rf "$SDK_DIR/cmdline-tools/latest"
    mv /tmp/sf-cmdline/cmdline-tools "$SDK_DIR/cmdline-tools/latest"
    rm -rf /tmp/sf-cmdline /tmp/sf-cmdline.zip
  fi

  export ANDROID_HOME="$SDK_DIR"
  export ANDROID_SDK_ROOT="$SDK_DIR"
  export PATH="$SDK_DIR/cmdline-tools/latest/bin:$SDK_DIR/platform-tools:$PATH"

  yes | sdkmanager --licenses >/dev/null 2>&1 || true
  sdkmanager "platform-tools" "platforms;android-34" "build-tools;34.0.0"

  if ! command -v gradle >/dev/null 2>&1; then
    if [ ! -x "$SDK_DIR/gradle/gradle-8.7/bin/gradle" ]; then
      echo "Downloading Gradle 8.7..."
      curl -L "https://services.gradle.org/distributions/gradle-8.7-bin.zip" -o /tmp/gradle-8.7.zip
      unzip -q -o /tmp/gradle-8.7.zip -d "$SDK_DIR/gradle"
      rm -f /tmp/gradle-8.7.zip
    fi
    export PATH="$SDK_DIR/gradle/gradle-8.7/bin:$PATH"
  fi

  cd "$ROOT_DIR/android"
  gradle assembleDebug
  cp -f "$ROOT_DIR/android/app/build/outputs/apk/debug/app-debug.apk" "$OUT_DIR/SpriteForge-debug.apk"
}

case "$MODE" in
  --desktop) build_desktop ;;
  --apk) build_apk ;;
  *) build_desktop; build_apk ;;
esac

echo ""
echo "=== ALL DONE! ==="
echo "Built files copied to: $OUT_DIR"
ls -lh "$OUT_DIR" || true

# Auto-launch desktop binary if built
BIN="$ROOT_DIR/desktop/src-tauri/target/release/spriteforge-studio"
if [ -x "$BIN" ]; then
  echo "Launching SpriteForge Studio..."
  nohup "$BIN" >/dev/null 2>&1 &
fi
