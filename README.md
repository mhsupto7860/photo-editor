# SnapLab — Free Photo Editor

[![Quality checks](https://github.com/mhsupto7860/photo-editor/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/mhsupto7860/photo-editor/actions/workflows/quality.yml)
[![GitHub Pages](https://img.shields.io/badge/demo-live-7457ef)](https://mhsupto7860.github.io/photo-editor/)

**A private, browser-based photo editor.** SnapLab provides useful photo-editing tools without an account, backend, subscription, or API key.

**Live app:** https://mhsupto7860.github.io/photo-editor/

## Features

- **Adjustments:** brightness, contrast, saturation, warmth and blur.
- **Looks:** Original, Vivid, Soft, Cinematic, Golden Hour, B&W, Vintage, Cool, Rose, Forest, Matte, Dramatic, Pastel and Noir.
- **Crop & transform:** preset aspect ratios, freehand crop, rotate and flip.
- **Text & stickers:** captions, emoji, text position, size, color and background.
- **Studio tools:** freehand brush, eraser, drawing undo/redo, vignette, film grain and photo frames.
- **Export:** PNG, JPG and WEBP with output-dimension and quality controls.
- **Installable PWA:** add SnapLab to a supported device and reopen the editor offline after the app shell has been cached.
- **Responsive UI:** desktop, tablet and mobile layouts; keyboard-accessible controls.

## Quick start

No build step or package installation is required.

1. Open the [live app](https://mhsupto7860.github.io/photo-editor/), or clone this repository.
2. Open `index.html` in a modern browser.
3. Select a photo or drag one onto the workspace.
4. Edit it and export a new copy.

For local offline/PWA testing, serve the folder from `localhost` rather than opening the file directly. Service workers require HTTPS or localhost.

## Install on a device

- **Desktop / Android:** open the app and use the **Install** button when your browser supports installation. The browser menu may also offer **Install app** or **Add to Home screen**.
- **iPhone / iPad:** open the app in Safari, tap **Share**, then **Add to Home Screen**.

The first visit needs an internet connection so the service worker can cache the app shell. Image files you choose are not cached by the service worker.

## Project structure

```text
.
├── index.html
├── manifest.webmanifest
├── sw.js
├── icon.svg
├── assets/
│   ├── css/
│   │   └── styles.css
│   └── js/
│       ├── editor.js
│       ├── studio.js
│       └── pwa.js
├── docs/
│   └── ARCHITECTURE.md
├── scripts/
│   └── check-project.mjs
└── .github/
    └── workflows/
        └── quality.yml
```

## Quality checks

The project has no runtime dependencies. With Node.js 20 or newer installed, run:

```bash
npm test
```

The check verifies required app files, local asset references, manifest JSON, duplicate HTML IDs, and JavaScript syntax. GitHub Actions runs the same check on pushes and pull requests.

## Privacy

- Images are processed in your browser with the Canvas API.
- SnapLab does not upload your selected photos to an app server.
- Export creates a new file and does not overwrite the original.
- The service worker caches only the app shell (HTML, CSS, JavaScript, manifest and icon), not your photos.

## Current limitations

- AI background removal, generative image editing and cloud sync are not included; they require a model/service or backend and are not part of the no-API-key edition.
- Animated GIF editing is limited to the frame displayed by the browser.
- Very large images may be limited by available device memory.

## Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Security reports should follow [SECURITY.md](SECURITY.md).

## License

No open-source license has been added to this repository yet. All rights remain with the repository owner unless a license is added.
