# SnapLab — Free Photo Editor

A lightweight, responsive photo editor that runs entirely in your browser. No account, backend, API key, build step, or third-party JavaScript library is required.

## Features

- Open local JPG, PNG, WEBP and other browser-supported image formats
- Adjust brightness, contrast, saturation, temperature and blur
- One-tap looks: Original, Vivid, Soft, Cinematic, Golden Hour, B&W, Vintage and Cool
- Center crop with common aspect ratios
- Rotate and flip
- Add a caption or emoji, choose its size and color, and toggle text shadow
- Undo/redo, reset, zoom, and export as PNG or JPG
- Responsive layout for desktop and mobile

## Run locally

Open `index.html` in a modern browser. There is no install or build command.

## Publish free with GitHub Pages

1. Open this repository on GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Choose branch **main** and folder **/(root)**, then click **Save**.
5. After GitHub Pages finishes publishing, your site will be available at:
   `https://mhsupto7860.github.io/photo-editor/`

## Privacy

Image processing happens in the browser with the HTML Canvas API. Photos are not uploaded to a SnapLab server. Downloading an edited image creates a new file and does not overwrite the original.

## Notes

- Animated GIFs are opened as a browser image; editing/export uses the displayed frame.
- AI background removal and generative AI features are not included in this API-key-free version.
