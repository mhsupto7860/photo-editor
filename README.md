# SnapLab — Free Photo Editor

SnapLab is a responsive photo editor that runs entirely in your browser. No account, backend, API key, build step, or third-party JavaScript library is required.

## Editing features

- Open local JPG, PNG, WEBP and other browser-supported image formats (up to 35 MB)
- Adjust brightness, contrast, saturation, warmth and blur
- One-tap looks: Original, Vivid, Soft, Cinematic, Golden Hour, B&W, Vintage, Cool, Rose, Forest, Matte, Dramatic, Pastel and Noir
- Vignette and film-grain atmosphere effects
- Crop with common aspect ratios or draw a freehand crop rectangle
- Rotate and flip
- Add text, captions, emoji stickers, choose caption position and background
- Draw and erase freehand marks on a separate overlay layer
- Add white, black, Polaroid and film-strip frames
- Undo/redo for the base editor, reset, zoom and drag-and-drop image loading
- Export as PNG, JPG or WEBP; choose output dimensions and image quality

## Run locally

Open `index.html` in a modern browser. There is no install or build command.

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
