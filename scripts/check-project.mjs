import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const required = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "icon.svg",
  "assets/css/styles.css",
  "assets/js/editor.js",
  "assets/js/phase1.js",
  "assets/js/phase2.js",
  "assets/js/phase3.js",
  "assets/js/studio.js",
  "assets/js/draft.js",
  "assets/js/resize.js",
  "assets/js/pwa.js"
];

for (const file of required) {
  assert.ok(existsSync(resolve(root, file)), "Missing required project file: " + file);
}

const html = readFileSync(resolve(root, "index.html"), "utf8");
const manifest = JSON.parse(readFileSync(resolve(root, "manifest.webmanifest"), "utf8"));
const serviceWorker = readFileSync(resolve(root, "sw.js"), "utf8");

assert.match(html, /<title>SnapLab — Free Photo Editor<\/title>/);
for (const featureId of ["compareBtn", "themeToggle", "shortcutsHelpBtn", "shortcutsDialog", "customPresetName", "saveCustomPreset", "customPresetList", "hslChannel", "hslHue", "hslSaturation", "hslLightness", "curveGraph", "curveChannel", "layerPhotoVisible", "layerRetouchVisible", "layerStudioVisible", "retouchMode", "retouchBrush", "clearRetouch", "aiRemoveBackground", "aiMaskBrush", "aiMaskEraser", "aiMaskStop", "aiBrushSize", "aiClearMask", "aiRemoveObject", "aiUpscale", "aiProgress", "aiResultPreview", "aiDownloadResult", "aiOpenResult", "copyImageBtn", "draftStatus", "saveDraftBtn", "restoreDraftBtn", "deleteDraftBtn", "resizePreset", "resizeWidth", "resizeHeight", "resizeLockRatio", "resizeEstimate", "resizeDownloadBtn", "resizeUseBtn"]) {
  assert.ok(html.includes('id="' + featureId + '"'), "Missing Phase 1 control: " + featureId);
}

for (const path of [
  "./assets/css/styles.css",
  "./assets/js/editor.js",
  "./assets/js/phase1.js",
  "./assets/js/phase2.js",
  "./assets/js/phase3.js",
  "./assets/js/studio.js",
  "./assets/js/draft.js",
  "./assets/js/resize.js",
  "./assets/js/pwa.js"
]) {
  assert.ok(html.includes(path), "HTML entry point is missing " + path);
  assert.ok(existsSync(resolve(root, path.slice(2))), "Local asset not found: " + path);
}
assert.ok(readFileSync(resolve(root, "assets/js/editor.js"), "utf8").includes("applyAdvancedAdjustments(ctx,w,h,state.advanced)"), "Advanced color pipeline is not connected to the editor.");
const studioSource = readFileSync(resolve(root, "assets/js/studio.js"), "utf8");
assert.ok(studioSource.includes('qs("#retouchOverlay")'), "Studio export must include the retouch layer.");
assert.ok(studioSource.includes('navigator.clipboard.write') && studioSource.includes('new ClipboardItem({"image/png"'), "Copy image must use the browser PNG clipboard API.");
const aiSource = readFileSync(resolve(root, "assets/js/phase3.js"), "utf8");
assert.ok(aiSource.includes("Xenova/modnet") && aiSource.includes("lama_512_int8.onnx") && aiSource.includes("model_fp16.onnx"), "AI model providers are not configured.");
assert.ok(aiSource.includes("pipeline(dataUrl)") && aiSource.includes("crypto.subtle.digest") && aiSource.includes("MODEL_URLS"), "AI local inference or model integrity checks are missing.");
assert.ok(aiSource.includes("MAX_AI_SOURCE_PIXELS") && aiSource.includes("maskCanvas.dataset.wired"), "AI image limits or lazy mask allocation are missing.");
assert.ok(aiSource.includes("new DataTransfer()") && aiSource.includes('fileInput.dispatchEvent(new Event("change"'), "AI results must be reopenable in the main editor.");
const resizeSource = readFileSync(resolve(root, "assets/js/resize.js"), "utf8");
assert.ok(resizeSource.includes("MAX_RESIZE_PIXELS") && resizeSource.includes("6000000") && resizeSource.includes("4000000"), "Resize safety limit or AI-ready presets are missing.");
const draftSource = readFileSync(resolve(root, "assets/js/draft.js"), "utf8");
assert.ok(draftSource.includes("indexedDB.open") && draftSource.includes("AUTO_SAVE_DELAY") && draftSource.includes("createRecoveryBlob"), "Local IndexedDB draft recovery is not connected.");
assert.ok(draftSource.includes("MAX_DRAFT_BYTES") && draftSource.includes("new DataTransfer()"), "Local draft storage bounds or restore flow are missing.");
assert.ok(studioSource.includes("createRecoveryBlob:function") && studioSource.includes("buildCompositeCanvas(2560)"), "Studio must expose a capped flattened recovery snapshot.");
assert.ok(html.includes("Separate layers, hidden layers and undo history are not preserved"), "Draft recovery limitations must be disclosed in the UI.");
assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, "Inline scripts should stay in external JS files.");

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
assert.deepEqual([...new Set(duplicates)], [], "HTML element IDs must be unique.");

assert.equal(manifest.name, "SnapLab — Free Photo Editor");
assert.equal(manifest.display, "standalone");
assert.match(serviceWorker, /snaplab-shell-v[0-9]+/);
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);
for (const icon of manifest.icons) {
  const iconPath = icon.src.replace(/^\.\//, "");
  assert.ok(existsSync(resolve(root, iconPath)), "Manifest icon not found: " + icon.src);
}

for (const asset of [
  "./assets/css/styles.css",
  "./assets/js/editor.js",
  "./assets/js/phase1.js",
  "./assets/js/phase2.js",
  "./assets/js/phase3.js",
  "./assets/js/studio.js",
  "./assets/js/resize.js",
  "./assets/js/pwa.js",
  "./manifest.webmanifest",
  "./icon.svg"
]) {
  assert.ok(serviceWorker.includes(asset), "PWA shell is missing " + asset);
}

for (const file of [
  "assets/js/editor.js",
  "assets/js/phase1.js",
  "assets/js/phase2.js",
  "assets/js/phase3.js",
  "assets/js/studio.js",
  "assets/js/draft.js",
  "assets/js/resize.js",
  "assets/js/pwa.js",
  "sw.js"
]) {
  const result = spawnSync(process.execPath, ["--check", resolve(root, file)], { encoding: "utf8" });
  assert.equal(result.status, 0, "JavaScript syntax check failed for " + file + ":\n" + result.stderr);
}

console.log("SnapLab quality checks passed.");
console.log("Checked " + required.length + " app files, " + ids.length + " HTML IDs, PWA manifest and 8 JavaScript files.");
