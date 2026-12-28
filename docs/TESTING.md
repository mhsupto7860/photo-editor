# Testing Guide

SnapLab has a lightweight static quality check. Because photo rendering, touch input, browser downloads and PWA installation depend on real browser behaviour, use this checklist before a release.

## Automated check

Requirements: Node.js 20 or newer.

```bash
npm test
```

GitHub Actions runs the same static checks on pushes and pull requests. CodeQL separately analyses the JavaScript source. Neither workflow replaces the manual checks below.

## Manual smoke-test checklist

Use non-sensitive sample images. Test a small image and a larger image where device memory permits.

- [ ] Open the app and confirm the editor loads without console errors.
- [ ] Upload an image using the file picker.
- [ ] Drag and drop an image onto the workspace.
- [ ] Adjust brightness, contrast, saturation, warmth and blur.
- [ ] Apply presets, crop, rotate and flip.
- [ ] Add text, stickers and drawings; verify undo and redo.
- [ ] Apply vignette, grain and a frame.
- [ ] Export PNG, JPG and WEBP; open each exported file.
- [ ] Make several edits, wait for local draft autosave, reload, and confirm the recovery status appears.
- [ ] Restore the local draft and verify the flattened image visually matches the saved visible composition.
- [ ] Confirm recovery does not claim to restore separate layers, hidden layers or undo history.
- [ ] Delete the local draft and verify the recovery controls return to the empty state.
- [ ] Reload the page and confirm the editor starts in a clean state when no draft is restored.
- [ ] Toggle dark/light theme and confirm the preference survives a reload.
- [ ] Apply edits, switch to Compare, verify the original is shown, then return to the edited preview.
- [ ] Save a named custom preset, reload, apply it and delete it.
- [ ] Open the keyboard help dialog; test B, D, 1–5 and confirm shortcuts do not fire while typing in a field.
- [ ] In Advanced, move each HSL slider on a colorful sample photo; confirm only the selected color family changes noticeably.
- [ ] Select Master, Red, Green and Blue curves; drag interior points and use Reset channel / Reset all.
- [ ] Toggle each built-in layer and test its opacity; confirm export reflects the selected visibility and opacity.
- [ ] Use Clone Stamp to copy nearby pixels, then erase and clear the retouch layer.
- [ ] Run portrait background removal; verify the transparent result has a usable subject matte and downloads as PNG.
- [ ] Paint an object mask with the AI brush, erase part of the mask, run LaMa and inspect the inpainted output.
- [ ] Run Real-ESRGAN 4× and verify output dimensions and the downloaded PNG.
- [ ] Confirm the first-use model/runtime download starts only after an AI action is selected and that no photo or mask upload request is made.
- [ ] Test AI tools on a lower-memory mobile browser; confirm failures are reported clearly and the source image remains unchanged.
- [ ] Export after combining retouch and Studio+ drawing/captions; confirm both overlays appear in the result.
- [ ] Test Advanced color tools on a photo below 16 megapixels and confirm the UI warns rather than allocating a large pixel buffer above the limit.
- [ ] On a supported browser, install the PWA and launch it from the home screen.
- [ ] After the first successful cache, test the app shell while offline.
- [ ] Confirm that selected photos are not uploaded by the application.

## Device coverage

Before a release, record the actual browser/device combinations tested. A useful baseline is one current desktop browser, one Android browser and Safari on iOS where available. Do not mark a device as tested unless it was actually exercised.

## Reporting results

Include browser name/version, operating system, steps to reproduce and expected/actual behaviour. Never attach private photos or personal data to a public issue.
