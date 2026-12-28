# SnapLab — Free Browser Photo Editor

[![Quality checks](https://github.com/mhsupto7860/photo-editor/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/mhsupto7860/photo-editor/actions/workflows/quality.yml)
[![CodeQL](https://github.com/mhsupto7860/photo-editor/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/mhsupto7860/photo-editor/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Live demo](https://img.shields.io/badge/demo-live-7457ef)](https://mhsupto7860.github.io/photo-editor/)

**A privacy-first photo editor that runs in your browser.** Edit, crop, draw, add creative effects and export images without an account, subscription, backend service or API key.

**[Open SnapLab](https://mhsupto7860.github.io/photo-editor/)**

## Features

- **Photo adjustments:** brightness, contrast, saturation, warmth and blur.
- **Creative looks:** Original, Vivid, Soft, Cinematic, Golden Hour, B&W, Vintage, Cool, Rose, Forest, Matte, Dramatic, Pastel and Noir.
- **Crop and transform:** preset aspect ratios, freehand crop, rotate and flip.
- **Text and stickers:** captions, emoji, position, size, color and background.
- **Studio tools:** freehand brush, eraser, drawing undo/redo, vignette, film grain and photo frames.
- **HSL Color Mixer:** target red, orange, yellow, green, aqua, blue, purple or magenta and adjust hue, saturation and lightness.
- **Tone Curves:** edit Master, Red, Green and Blue curves with draggable control points.
- **Layer controls:** show/hide and change opacity for the base photo, retouch layer and Studio+ overlay.
- **Retouch:** use a non-destructive Clone Stamp and retouch eraser on a separate overlay layer.
- **Local AI Studio:** portrait background removal, brush-guided LaMa object removal and Real-ESRGAN 4× image upscaling. Preview, download or reopen AI results in the main editor to continue editing; models download on demand and run in the browser.

- **Resize & optimize:** set exact pixel dimensions, lock the aspect ratio, use 6 MP / 4 MP AI-ready presets, and download or reopen a flattened copy in the editor.
- **Flexible export:** PNG, JPG and WEBP with output-dimension and quality controls, plus one-click PNG copy to the system clipboard on supported browsers.
- **Local draft recovery:** automatic browser-local IndexedDB snapshots with manual save, restore and delete controls. Recovery is a flattened preview (up to 2560 px), not a layered project file or cloud backup.
- **Installable PWA:** install on supported devices and reopen the cached app shell offline.
- **Responsive interface:** layouts for desktop, tablet and mobile, with keyboard-accessible controls.

## Get started

No build step, package installation or API key is required.

1. Open the [live app](https://mhsupto7860.github.io/photo-editor/), or clone this repository.
2. Open `index.html` in a modern browser for basic editing.
3. Select a photo or drag it onto the workspace.
4. Edit your image and export a new copy.

To test installation or offline mode locally, serve the project from `localhost`. Service workers require HTTPS or localhost and do not work from a plain `file://` URL.

## Install SnapLab

- **Desktop / Android:** use the in-app **Install** button when supported, or your browser's **Install app** / **Add to Home screen** menu.
- **iPhone / iPad:** open the app in Safari, tap **Share**, then **Add to Home Screen**.

The first visit needs an internet connection so the service worker can cache the app shell. Photos selected by the user are not added to the service-worker cache.

## Privacy by design

- Image editing and export are performed locally in the browser using the Canvas API.
- SnapLab's application code does not upload selected photos to an app backend.
- Export creates a new file; it does not overwrite the source image.
- The service worker caches only static app-shell files (HTML, CSS, JavaScript, manifest and icon), not user photos.
- Optional recovery snapshots are stored only in this browser's IndexedDB and are never sent to a SnapLab server. Browser storage can be cleared or evicted by the browser; do not treat it as a permanent backup.
- The project does not require analytics, an account, or third-party API credentials.
- AI tools fetch model files only after the user requests a tool; selected photo pixels stay in browser memory and are not uploaded to model hosts.
- Resize & Optimize composes and encodes image copies locally using the Canvas API.

As with any hosted website, the hosting provider may process ordinary connection requests. This does not mean your selected image is uploaded by SnapLab.

## Project structure

```text
.
├── index.html
├── manifest.webmanifest
├── sw.js
├── icon.svg
├── assets/
│   ├── css/styles.css
│   └── js/
│       ├── editor.js
│       ├── phase1.js
│       ├── phase2.js
│       ├── phase3.js
│       ├── studio.js
│       ├── draft.js
│       ├── resize.js
│       └── pwa.js
├── docs/
│   ├── AI-MODELS.md
│   ├── ARCHITECTURE.md
│   ├── TESTING.md
│   └── RELEASING.md
├── scripts/check-project.mjs
└── .github/
    ├── ISSUE_TEMPLATE/
    ├── PULL_REQUEST_TEMPLATE.md
    └── workflows/
```

## Quality checks

The project has no npm build step or server-side runtime. Optional AI Studio imports browser runtimes from public CDNs and downloads open model weights only after you start an AI tool. With Node.js 20 or newer, run:

```bash
npm test
```

The checks verify required files, local asset references, manifest configuration, duplicate HTML IDs, PWA precache entries, AI and local-draft wiring, and JavaScript syntax. GitHub Actions runs the checks on pushes and pull requests. CodeQL performs scheduled and change-triggered static security analysis.

Advanced HSL/curve pixel processing is limited to images up to 16 megapixels to reduce the risk of excessive browser memory use. The three built-in layers have visibility and opacity controls; arbitrary layer creation and reordering are not included yet. Clone Stamp is a nearby-pixel copy tool, not a content-aware healing algorithm. AI model limits, licences and first-run download details are listed in [AI-MODELS.md](docs/AI-MODELS.md).

These automated checks are not a replacement for hands-on browser testing. See [the testing checklist](docs/TESTING.md).

## Contributing

Bug reports, thoughtful feature requests and pull requests are welcome. Please read:

- [Contributing guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security policy](SECURITY.md)

Use the repository's issue forms when reporting a bug or suggesting a feature.

## License

SnapLab is released under the [MIT License](LICENSE).
