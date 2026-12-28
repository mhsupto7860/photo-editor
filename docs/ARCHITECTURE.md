# Architecture

SnapLab is a static, client-side photo editor. It intentionally has no backend, runtime package dependencies, or API credentials.

## Entry point

- `index.html` provides the semantic application shell and loads local assets.
- `assets/css/styles.css` contains layout, controls, responsive breakpoints and accessibility styling.
- `assets/js/editor.js` manages the base canvas, image loading, adjustments, built-in presets, crop/transform, text, export, original-image preview and a small public interface for add-on tools.
- `assets/js/phase1.js` adds local dark/light theme preference, original-vs-edited comparison, keyboard shortcuts and browser-local custom adjustment presets.
- `assets/js/phase2.js` manages HSL and tone-curve controls, the built-in three-layer visibility/opacity controls, and a lazily allocated Clone Stamp/eraser overlay.
- `assets/js/phase3.js` loads optional browser AI runtimes on demand, runs portrait segmentation, LaMa inpainting and Real-ESRGAN upscaling locally, and provides the object-removal brush mask.
- `assets/js/studio.js` manages the Studio overlay: drawing, erasing, captions, stickers, crop selection, frame treatments and composite export.
- `assets/js/draft.js` stores a capped flattened recovery snapshot in IndexedDB, with explicit restore and delete controls.
- `assets/js/pwa.js` handles the install prompt and service-worker registration.

## Image flow

1. The user selects or drops a local image.
2. The browser decodes the file into an in-memory image object.
3. The editor renders adjustments to an HTML canvas.
4. HSL channel adjustments and Master/RGB curve lookup tables are applied to rendered pixels when non-neutral settings are active (up to 16 megapixels).
5. Retouch and Studio+ annotations remain on separate transparent canvases. The export composer respects their visibility and opacity.
6. Optional AI tools read the current editor canvas locally. Background removal applies a foreground matte; object removal sends a 512 × 512 RGB+mask tensor into LaMa; upscaling uses a 4× Real-ESRGAN ONNX model with a maximum 512 px input side.
7. AI output is previewed separately and downloaded as a new PNG; it does not automatically replace the current editor image.
8. Export creates a new PNG, JPG or WEBP download.
9. After editing interactions, an optional recovery module writes a flattened composite snapshot (maximum 2560 px long edge) to browser IndexedDB. Restore imports that snapshot as a new flattened editor image; it does not reconstruct individual layers, hidden content, or undo history.

The original input file is not modified. No image upload endpoint exists. AI tools download runtime/model files from publishers only after the user presses the matching tool button; photo pixels and object-selection masks are processed locally and are not sent to those hosts. Model credits, sizes and caveats are listed in [AI-MODELS.md](AI-MODELS.md). The layer panel manages three built-in layers (photo, retouch and Studio+); it does not yet support arbitrary layer creation or reordering. Clone Stamp copies nearby pixels rather than running content-aware healing. User theme and custom adjustment presets are stored in local browser storage and are not synced to a server. Local recovery snapshots use IndexedDB on the same device; browser storage may be cleared or evicted and is not a permanent backup.

## Offline behavior

`sw.js` precaches the HTML entry point, local CSS/JavaScript, manifest and app icon. Navigation is network-first with a cached app-shell fallback; same-origin static resources use cache-first behavior. User-selected photos are blob/local data and are not added to the service-worker cache.

The cache name is versioned. Activation removes older SnapLab shell caches only, not caches belonging to other applications on the same origin.

## Quality gate

`npm test` runs `scripts/check-project.mjs`. GitHub Actions executes the same checks on pushes and pull requests. Core editing has no npm runtime dependency or backend. AI Studio optionally imports Transformers.js and ONNX Runtime Web from pinned public CDN versions.
