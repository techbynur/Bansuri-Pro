# Bansuri Pro Premium 2.1

## Complete replacement package
This ZIP is the complete replacement for the previous Bansuri Pro version. Do not merge old code with these files.

### Included
- `index.html`, `style.css`, `script.js`
- `manifest.webmanifest`, `sw.js`
- `assets/logo.png`, `assets/logo.gif`
- `icons/icon-192.png`, `icons/icon-512.png`
- Capacitor starter files and this README

### Screen orientation
Tap the ↻ control in the app header to cycle Auto → Portrait → Landscape. Orientation locking depends on browser/device support and often requires the app to be installed and/or fullscreen. If the browser refuses a lock, enable Android Auto-rotate and rotate the phone; the layout is responsive and adapts to landscape automatically. The manifest allows either orientation.

### Replace the old GitHub Pages version
1. Download and extract this ZIP.
2. Open the existing `Bansuri-Pro` repository.
3. Delete the old repository-root app files/folders, or replace them with the new matching files.
4. Upload the contents inside `Bansuri-Pro-Premium-2.1` directly into the repository root (not an extra nested folder).
5. Keep `assets/` and `icons/` folders intact.
6. Commit changes to the `main` branch.
7. In Settings → Pages, confirm Deploy from a branch → `main` → `/(root)`.
8. Wait for deployment, then open the same GitHub Pages URL. If the old version remains, clear browser site data/cache or use a private tab once.

### Install on phone
Open the HTTPS GitHub Pages URL in Chrome. Use the app's install icon if it appears, or Chrome menu → Install app / Add to Home screen. PWA install support depends on device/browser.

### Android APK
This ZIP includes a Capacitor scaffold, not a compiled APK. Building an APK requires Android build tooling (Node.js, Android SDK and Android Studio, or a compatible cloud build environment). GitHub Pages publishes the web app but does not compile APK files.

### Audio accuracy
- Realistic is a synthesized flute-like tone, not an authentic recording.
- Digital uses a more synthetic harmonic character.
- My Sample lets you load your own licensed WAV/MP3 flute recording.
- Presets modify tone color/effects; they are not complete pre-recorded Bengali folk songs or raga performances.
- The starter fingering map is approximate and may need calibration for a specific bansuri scale.
- Breath mode detects microphone sound level, not physical airflow. HTTPS and microphone permission are required.
- Recording export uses the audio format supported by the browser, commonly WebM/Opus.

### Orientation limitation
Web pages cannot force every phone to rotate. The app offers an orientation control where supported; otherwise use Android Quick Settings → Auto-rotate.
