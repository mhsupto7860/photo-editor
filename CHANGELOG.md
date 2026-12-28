# Changelog

## 1.9.0 — Local draft recovery (Phase 7)

- Added browser-local IndexedDB autosave with manual save, restore and delete controls.
- Recovery snapshots combine the visible composition and are capped at a 2560 px long edge.
- Added explicit flattened-snapshot and browser-storage limitations in the UI and documentation.
- Included the recovery module in the offline app shell and automated quality checks.


## 1.5.0 — Local AI Studio (Phase 3)

- Added opt-in portrait background removal with MODNet.
- Added brush/eraser selection and LaMa inpainting for object removal.
- Added Real-ESRGAN 4× upscaling with WebGPU and WASM execution paths.
- Added on-demand model loading, progress feedback, model-size bounds and SHA-256 verification for downloaded AI weights.
- Added model credits, privacy notes and manual AI testing guidance.


## 1.4.0 — Advanced editing tools (Phase 2)

- Added targeted HSL color mixing across eight color ranges.
- Added Master, Red, Green and Blue tone curves with draggable control points.
- Added visibility and opacity controls for the photo, retouch and Studio+ layers.
- Added a non-destructive Clone Stamp and retouch eraser layer.
- Included retouch and layer opacity/visibility in Studio crop and export composition.
- Lazy-allocated the retouch canvas and capped advanced pixel processing at 16 megapixels.


## 1.2.0 — Repository and engineering polish

- Split styles and application scripts into dedicated asset files.
- Added a no-dependency quality-check script and GitHub Actions workflow.
- Improved keyboard focus visibility, skip navigation and responsive details.
- Versioned and narrowed service-worker cache cleanup to SnapLab caches only.
- Improved README, architecture, contribution and security documentation.

## 1.1.0 — Studio+ and installable app

- Added freehand drawing, eraser, captions, stickers, frames, vignette and film grain.
- Added PNG, JPG and WEBP export with size/quality controls.
- Added PWA manifest, app icon, installation prompt and offline app-shell caching.
