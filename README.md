# SpriteForge Studio

**SpriteForge Studio** is a 100% offline, local-first pixel art, animation, 3D sprite-stacking, sheet slicing, and tilemap workstation built for **Web (PWA)**, **Desktop (Linux, Windows, macOS via Tauri v2)**, and **Android (Kotlin WebView + native bridges)**.

All projects, layers, frames, palettes, 3D voxel stacks, tilemaps, and Vault assets are stored locally on your device with zero cloud dependencies.

---

## Core Modules

| Module | File (`web/`) | Highlights |
| :--- | :--- | :--- |
| **Home Hub** | `index.html` | Starter sprite templates (Slime, Sword, Coin), saved project thumbnails, local storage manager, interactive 5-quest tutorial, and link to `downloads.html`. |
| **2D Pixel Studio** | `studio.html` | 22 drawing/selection tools (Pencil with Pixel-Perfect & stylus pressure, Eraser, Eyedropper, Bucket, Replace Color, Linear Gradient, Spray, Bayer Dither, Shade, Line, Rect, Ellipse, Marquee, Magic Wand, Lasso, Bezier Curve, Jumble, Custom Stamp), Mirror X/Y, 4/6/8-way radial symmetry, tiled mode, drag-and-drop layers with blend modes & opacity, multi-frame timeline with tags, linked cels, cel tweening, onion skinning, 2D normal-map layer generator, indexed color mode, and customizable themes/panels. |
| **3D Voxel Sprite-Stacker** | `stacker.html` | Orthographic 3D voxel editor (`Add`, `Erase`, `Paint`, `Pick`, `Box`, `Orbit`), Mirror L/R, Auto-Shade Stack, Z cutaway slider, live rotating sprite-stack preview, `.obj` 3D mesh export, 16× turntable PNG, layers PNG, and direct send-to-2D-Studio. |
| **Sheet Slicer** | `slicer.html` | Auto-contour and uniform grid sprite-sheet slicing with threshold/gap controls, Push to Vault, and Open as Frames in Studio. |
| **Asset Vault** | `vault.html` | File-explorer layout with folders (`All`, `Sprites`, `3D Stacks`, `Sliced`, custom folders with inline rename/delete), search, Grid/List views, inline rename, and ZIP export. |
| **Flipbook Sequencer** | `flipbook.html` | Multi-sprite animation sequencer with Vault / Saved Projects loader, live FPS slider, and playback monitor. |
| **Tilemap Editor** | `tilemap.html` | 8×8, 12×12, and 16×16 grids with 4-bit auto-tiling, Vault sprite stamping, PNG export, and **Tiled `.tmx` / `.json`** level data export. |
| **Downloads Page** | `downloads.html` | OS auto-detection (Windows, macOS, Linux, Android) and direct GitHub Release download links. |

---

## Supported Import & Export Formats

* **Native Project:** `.sprf` (SpriteForge project format; legacy `.sf` and `.sforge.json` also supported on import)
* **Aseprite Binary:** `.aseprite` / `.ase` (32bpp RGBA multi-layer & multi-frame import/export, including zlib-compressed cels on import)
* **Images & Animations:** `.png` (1×–16× nearest-neighbor), animated `.gif`, sprite sheet PNG + JSON (`.zip`)
* **3D & Level Data:** `.obj` 3D voxel mesh, `.tmx` (Tiled XML) and `.json` tilemaps

---

## Repository Structure

```text
.
├── .github/workflows/
│   └── build-all.yml        # Builds Windows, macOS, Linux & Android APK + publishes GitHub Release
├── web/                     # Standalone multi-page PWA (ready for Netlify Drop / GitHub Pages)
│   ├── index.html
│   ├── downloads.html
│   ├── studio.html / stacker.html / slicer.html / vault.html / flipbook.html / tilemap.html
│   ├── manifest.json / sw.js / icons/
│   ├── css/styles.css
│   └── js/
├── desktop/                 # Lightweight Tauri v2 desktop wrapper (Linux, Windows, macOS)
│   ├── src-tauri/           # Rust shell, native Save As dialog & .sprf/.aseprite file associations
│   ├── dist/                # Synced web frontend
│   └── package.json
├── android/                 # Kotlin Android Studio project (MediaStore Downloads + Share Sheet)
├── website/                 # Standalone GitHub Release download landing page
├── setup.sh                 # One-time local setup & build script (Linux / macOS)
└── setup.bat / setup.ps1    # One-time local setup & build script (Windows)
```

---

## Building & Deploying

### 1. Automated Cloud Builds (GitHub Actions + Releases)
Push this repository to GitHub with `.github/workflows/build-all.yml` at the root. Every push to `main`/`master` (or manual **Run workflow** in the **Actions** tab) compiles and publishes a GitHub Release (`v1.0.0`) containing:
* **Windows:** `.exe` installer and `.msi`
* **macOS:** `.dmg` disk image
* **Linux:** `.AppImage` and `.deb`
* **Android:** `SpriteForge-Android.apk`

> **Tip:** In `web/downloads.html` (or `website/index.html`), replace `YOUR_USERNAME/YOUR_REPO` with your GitHub `username/repo` so all download buttons point directly to your Release assets.

### 2. Deploying the Web App / PWA
Host the `web/` folder on any static host (Netlify Drop, Vercel, Cloudflare Pages, or GitHub Pages). Visitors on desktop or mobile can click **Install App** in Chrome or Edge to install SpriteForge offline.

### 3. Building Locally (Optional)
* **Linux / macOS:** Run `./setup.sh` (or `./setup.sh --desktop` / `./setup.sh --apk`) to install dependencies and output builds to `dist-builds/`.
* **Windows:** Double-click `setup.bat` (or run `setup.bat desktop` in Command Prompt to build only the Windows installer).

---

## License

Provided as part of the SpriteForge Studio workspace. Customize and distribute freely for your projects.
