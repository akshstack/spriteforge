#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
echo "=== SpriteForge Studio: One-Time Setup & Desktop Build ==="

OS="$(uname -s)"
if [ "$OS" = "Linux" ]; then
  if command -v apt-get >/dev/null 2>&1; then
    echo "[1/4] Installing Linux WebKitGTK & build dependencies (apt)..."
    sudo apt-get update
    sudo apt-get install -y libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev patchelf
  elif command -v dnf >/dev/null 2>&1; then
    echo "[1/4] Installing Linux WebKitGTK & build dependencies (dnf)..."
    sudo dnf install -y webkit2gtk4.1-devel openssl-devel curl wget file libappindicator-gtk3-devel librsvg2-devel @development-tools
  elif command -v pacman >/dev/null 2>&1; then
    echo "[1/4] Installing Linux WebKitGTK & build dependencies (pacman)..."
    sudo pacman -S --needed --noconfirm webkit2gtk-4.1 base-devel curl wget file openssl libappindicator-gtk3 librsvg patchelf
  fi
elif [ "$OS" = "Darwin" ]; then
  echo "[1/4] Checking Xcode Command Line Tools..."
  xcode-select -p >/dev/null 2>&1 || xcode-select --install
fi

if ! command -v cargo >/dev/null 2>&1; then
  echo "[2/4] Installing Rust toolchain..."
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
  # shellcheck disable=SC1091
  source "$HOME/.cargo/env"
else
  echo "[2/4] Rust already installed: $(rustc --version)"
fi

if ! command -v node >/dev/null 2>&1; then
  echo "[3/4] Node.js not found. Installing via nvm..."
  curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
  export NVM_DIR="$HOME/.nvm"
  # shellcheck disable=SC1091
  [ -s "$NVM_DIR/nvm.sh" ] && source "$NVM_DIR/nvm.sh"
  nvm install --lts
else
  echo "[3/4] Node.js already installed: $(node -v)"
fi

echo "[4/4] Installing Tauri CLI & building SpriteForge Studio..."
npm install
npm run build

echo ""
echo "=== Build Complete! ==="
echo "Your installers are in: $(pwd)/src-tauri/target/release/bundle/"
ls -la src-tauri/target/release/bundle/ || true
