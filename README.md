# SpriteForge Studio Workspace

## One-Time Setup & Run (Desktop + Android APK)
- **Linux / macOS:** `./setup.sh` (builds Desktop + `SpriteForge-debug.apk` into `dist-builds/` and launches the desktop app; pass `--desktop` or `--apk` to build only one).
- **Windows:** Double-click `setup.bat` (builds `.exe`/`.msi` + `SpriteForge-debug.apk` into `dist-builds/` and launches the desktop app).
- **GitHub Cloud Build (Zero local setup):** Push this folder to GitHub and `.github/workflows/build-all.yml` will build Linux (`.AppImage`/`.deb`), Windows (`.exe`/`.msi`), macOS (`.dmg`), and Android (`app-debug.apk`) automatically.
- **Web Only:** Open `web/index.html` directly in any browser.
