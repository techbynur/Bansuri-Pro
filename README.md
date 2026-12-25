# Bansuri Pro Premium 2.2.1 — corrected full replacement

Target site: https://techbynur.github.io/Bansuri-Pro/

Upload every file in this ZIP directly to the repository root (same level as index.html).
This package matches the root-level image layout shown in the repository screenshot:
logo.png, logo.gif, icon-192.png, icon-512.png.

Fixes:
- Header logo and app icon paths point to root-level files.
- Visible version label and document title updated to 2.2.1.
- Flute scales to the available mobile width instead of forcing horizontal overflow.
- Portrait/landscape responsive layout retained.
- New service worker cache name and network-first refresh clear old cached app versions.

After committing:
1. Wait for GitHub Pages deployment.
2. Open the site in Chrome.
3. If an installed/old cached copy remains, Chrome → Site settings → Storage → Clear data for techbynur.github.io, then reopen the site.
4. Enable Android Auto-rotate for physical landscape rotation. Browser orientation locking is device-dependent.

The built-in flute tones are synthesized; authentic bansuri sound requires actual recorded samples. This package is a web/PWA replacement, not a compiled APK.
