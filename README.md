# Bansuri Pro

Bansuri Pro is a mobile-friendly virtual flute web app prototype.

## Files
- `index.html` — app structure
- `style.css` — dark green and gold design
- `script.js` — touch flute, audio controls, microphone input and recording
- `assets/logo.png` — app logo
- `assets/logo.gif` — animated logo

## Run locally
Open `index.html` in a modern browser for touch mode. Microphone access generally requires HTTPS or localhost.

## Publish with GitHub Pages
1. Create a GitHub repository.
2. Extract this ZIP on your phone or computer.
3. Upload the contents of the `Bansuri-Pro` folder (not the ZIP itself) to the repository root.
4. Commit the files.
5. Open repository **Settings → Pages**.
6. Under Build and deployment, select **Deploy from a branch**.
7. Select branch `main` and folder `/ (root)`, then Save.
8. Wait for the published Pages URL to appear.

## Notes
- The flute sound is synthesized with the Web Audio API; it is a prototype approximation, not a sampled professional bansuri recording.
- Finger combinations are a simple starter mapping and should be refined for the exact flute scale and fingering tradition.
- Microphone breath mode detects sound level, not actual airflow. Use headphones and grant microphone permission.
- Recording is exported as WebM audio when supported by the browser.
