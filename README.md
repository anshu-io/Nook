# Nook

**Release:** `v1.0`

A sleek desktop notch workspace built for **macOS** and **Windows** with smooth spring animations, compact HUD overlays below the top bezel, and offline-ready desktop app support.

---

## Download — v1.0

Nook runs in the browser and installs as a standalone desktop app on both macOS and Windows.

| Platform | Download | How to install |
| :--- | :--- | :--- |
| **macOS** | [Download for Mac (v1.0)](#install-on-macos) | Chrome/Edge install icon, or Safari **File → Add to Dock** |
| **Windows** | [Download for Windows (v1.0)](#install-on-windows) | Edge/Chrome install icon, or menu **Apps → Install Nook** |

Inside the app, open the **Nook** menu in the top-left bar for separate **Download for Mac** and **Download for Windows** buttons (including native desktop app installation and downloadable `.webloc` / `.url` desktop shortcuts).

### Install on macOS
1. Open Nook in **Safari**, **Chrome**, or **Edge**.
2. In **Safari**: choose **File → Add to Dock**.
3. In **Chrome / Edge**: click the **Install** icon in the address bar (or open **Nook → Download for Mac** in the top menu).
4. Optional: download `Nook-v1.0-macOS.webloc` from the in-app **Download for Mac** dialog to place a quick launcher on your Desktop.

### Install on Windows
1. Open Nook in **Microsoft Edge** or **Google Chrome**.
2. Click the **Install app** icon in the address bar, or open **Menu → Apps → Install Nook**.
3. Optional: download `Nook-v1.0-Windows.url` from the in-app **Download for Windows** dialog to place a quick launcher on your Desktop.

---

## Features

- **Adaptive Notch Workspace**: Ultra-compact resting/hover notch with a `0.3s` hover delay, smooth iPhone Dynamic Island-style spring expansion, concave top-bezel ears, and optional camera lens glint.
- **Music Player**: Album art with subtle breathing animation, retro pixel LED equalizer, smooth hairline scrub slider, shuffle/repeat/favorites, selectable source (**Playing Now**, **Apple Music**, **Spotify**), and matching live date & time panel.
- **Calendar**: Full-month clickable calendar grid paired with a per-day events sidebar (add, complete, and delete events).
- **Timer**: Radial countdown ring paired with an iOS-style vertical-line tick ruler slider (1–60 minutes).
- **File & Folder Shelf**: Drag-and-drop storage for files and folders (no cluttered buttons), drag items out onto the desktop to move them, and share via **AirDrop**, **Quick Share**, **Blip**, **LocalSend**, **Messages**, **Mail**, **Nearby Share**, or custom apps.
- **Compact Below-Notch HUDs**: Volume, Brightness, Charging, Do Not Disturb, Headphones, Earbuds, Earphones, Timer Done, and automatic **red 20% Low Battery** alerts—all positioned below the top bezel band at exact notch width.
- **Mac & Windows Ready**: Auto-detects your OS and lets you switch between **Auto**, **Mac**, and **Windows** styles in Settings, with offline caching via Service Worker and reduced-motion support.

---

## Release Notes — v1.0

- First stable release (`v1.0.0`)
- Added **macOS** and **Windows** installable PWA support, custom icons, and offline caching
- Added **Auto / Mac / Windows** platform style switcher and OS-matched default sharing apps (**AirDrop** on Mac, **Quick Share** on Windows)
- Added separate **Download for Mac** and **Download for Windows** buttons with desktop shortcut launchers (`.webloc` and `.url`)
- Added `0.3s` notch hover delay for steadier pointer interaction
- Added smooth spring, blur-to-sharp, icon-swap, and state animations across every panel and control
- Added automatic **20% Low Battery** red visual alert and message
- Added Music source selector (**Playing Now**, **Apple Music**, **Spotify**)
- Hardened `.gitignore` for sensitive files, env vars, keys, and local data

---

## Development

```bash
npm install
npm run dev
```

### Build & Type Check

```bash
npm run lint
npm run build
```

---

## License

Apache-2.0
