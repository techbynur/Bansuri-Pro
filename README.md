# Bansuri Pro Premium 2.2 — Full replacement

This archive is arranged with `index.html`, `style.css`, and `script.js` at the ZIP root.
Upload the CONTENTS of this folder directly to the root of the existing `Bansuri-Pro` repository.

## Important file layout
- index.html
- style.css
- script.js
- manifest.webmanifest
- sw.js
- assets/logo.png and assets/logo.gif
- icons/icon-192.png and icons/icon-512.png

Do not upload an extra enclosing folder. Keep the `assets` and `icons` folders.

## GitHub Pages URL
https://techbynur.github.io/Bansuri-Pro/

## Replace old version
1. Extract this ZIP on your phone.
2. In GitHub repository `techbynur/Bansuri-Pro`, remove old root files and old asset files/folders that are being replaced.
3. Upload all files from the extracted folder directly to repository root.
4. Upload `assets` and `icons` folders with their contents.
5. Commit changes to `main`.
6. Settings → Pages → Deploy from a branch → `main` → `/(root)`.
7. Wait for the Pages deployment to finish.

## Refresh after deployment
Open the app URL in Chrome. If the old screen remains:
- Chrome → Settings → Site settings → All sites → `techbynur.github.io` → Clear & reset
- Reopen https://techbynur.github.io/Bansuri-Pro/
This clears the old service-worker cache and lets the new version load.

## Screen orientation
The app has an orientation selector. Actual screen locking depends on Android/browser support and may require installation/fullscreen. If locking is unavailable, enable Android Auto-rotate and rotate the phone; the layout is responsive.

## Sound note
The built-in flute tones are synthesized approximations, not a professional recording of a physical bansuri. Use My Sample to load a flute recording for authentic timbre. Breath mode reacts to microphone sound level and requires HTTPS plus microphone permission. Some browsers export recordings as WebM/Opus.

## Android app
GitHub Pages hosts the web app. It does not create an APK. A compiled APK requires Android build tools (or a compatible cloud build service).
