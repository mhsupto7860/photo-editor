# SnapLab — Free Photo Editor

SnapLab is a responsive photo editor that runs entirely in your browser. No account, backend, API key, build step, or third-party JavaScript library is required.

## Editing features

- Open local JPG, PNG, WEBP and other browser-supported image formats (up to 35 MB)
- Adjust brightness, contrast, saturation, warmth and blur
- One-tap looks: Original, Vivid, Soft, Cinematic, Golden Hour, B&W, Vintage, Cool, Rose, Forest, Matte, Dramatic, Pastel and Noir
- Crop with common aspect ratios or draw a freehand crop rectangle
- Rotate and flip
- Add text, captions, emoji stickers, choose caption position and background
- Draw and erase freehand marks on a separate overlay layer
- Add white, black, Polaroid and film-strip frames
- Vignette and film-grain atmosphere effects
- Undo/redo, reset, zoom and drag-and-drop image loading
- Export as PNG, JPG or WEBP with output size and quality controls

## Install and offline use

SnapLab is a Progressive Web App (PWA). On supported browsers, use **Install** in the top bar or the browser's install menu to add it to your device. On iPhone or iPad, use **Share → Add to Home Screen**.

After the app shell has loaded online once and the service worker has installed, the editor can reopen offline. The browser may need a short moment after the first visit to finish caching.

## Run locally

Open `index.html` in a modern browser. There is no install or build command. Service-worker offline support requires HTTPS (GitHub Pages provides this) or localhost.

## Publish with GitHub Pages

1. Open this repository on GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Choose branch **main** and folder **/(root)**, then click **Save**.
5. Your published site is available at:
   `https://mhsupto7860.github.io/photo-editor/`

## Privacy

Photo editing and export run in the browser using the HTML Canvas API. Photos are not uploaded to a SnapLab server. The original file is not overwritten.

## Notes

- Animated GIFs are opened as a browser image; editing/export uses the displayed frame.
- AI background removal and generative AI are not included because this API-key-free version is designed to work without a backend.
