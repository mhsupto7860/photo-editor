# Local AI Models — Credits, Licences and Limits

SnapLab downloads these optional model/runtime files only after the user starts the corresponding tool. The models execute in the browser. SnapLab does not send the selected photo or the painted object mask to model publishers.

## Background removal — MODNet

- Model: [Xenova/modnet](https://huggingface.co/Xenova/modnet)
- Task: portrait matting / background removal.
- Selected quantized ONNX weights: 6.63 MB (`onnx/model_quantized.onnx`), pinned to revision `fa2fa546052fba4c08921230a26cc69a333fca12`.
- Model licence: Apache-2.0.
- Runtime: [Transformers.js 4.3.2](https://github.com/huggingface/transformers.js), Apache-2.0.

MODNet is portrait-focused. It may not segment pets, products, vehicles or complex non-human subjects as well as a general-purpose segmentation model. Hair, translucent fabric and fine edges may need manual refinement in a future release.

## Object removal — LaMa

- Model: [g-ronimo/lama](https://huggingface.co/g-ronimo/lama), `lama_512_int8.onnx`, pinned to revision `7be723c92809c3b52f1bc11c1c403081b5243656`.
- Task: masked image inpainting at a fixed 512 × 512 input.
- Download size: approximately 62 MB.
- Model/export licence: Apache-2.0. SHA-256: `cab19978adc306622fe37ef60d4a52103b99c98141d499c2a2366a7ed1255dbe`.
- Training-data note: the model card reports Places2 training data under CC-BY 4.0; see the upstream card for attribution and use-specific obligations.

The user paints a mask. The app resizes the current canvas and mask to 512 × 512, runs local inpainting, then composites the generated patch back into the marked area. Results depend on the surrounding context and mask; large objects or complex backgrounds may leave artifacts. This is not generative fill or guaranteed seamless restoration.

## Image upscaling — Real-ESRGAN general v3 ×4

- Model: [realesr-general-x4v3](https://huggingface.co/skillsafe-ai/realesr-general-x4v3), pinned to revision `042a40bc4c918349ad3e2e607a68ae509a4c27b5`.
- Architecture: SRVGGNetCompact, 4× super-resolution.
- Model licence: BSD-3-Clause; credit to Xintao Wang / Real-ESRGAN.
- WebGPU weights: `model_fp16.onnx`, approximately 2.33 MB, SHA-256 `8dedfc4b8916f2426111561351bbd3c35d674214a3f5bc28190084cd15133a67`.
- CPU/WASM weights: `model.onnx`, approximately 4.64 MB, SHA-256 `a946f7a9397021b9b6b7e71df3d2821b04cc09ff244423b7ca79cb191ce4a00e`.

The app verifies the downloaded LaMa and upscaler files' SHA-256 before inference. To keep browser memory use predictable, the input's longest side is resized to at most 512 px before 4× inference, producing up to about 2048 px on the longest side. Super-resolution can synthesize plausible texture; it cannot recover detail that was never present.

## Browser runtime — ONNX Runtime Web

- Version: 1.31.1, loaded on demand from jsDelivr.
- Licence: MIT.
- Execution: WASM for LaMa and CPU fallback; WebGPU for the FP16 Real-ESRGAN variant when supported.

## Privacy and first-run requirements

- Model weights and runtime JavaScript are downloaded from publishers/CDN only after an AI action is started.
- The input image, mask and result remain in browser memory. No photo-upload API or cloud-inference endpoint is used.
- An internet connection is needed the first time a runtime/model is fetched. Browser HTTP caching may help later sessions, but the app does not guarantee that every browser preserves these files for offline reuse.
- Large models may use substantial RAM and run slowly or fail on older phones. AI tools are optional; core editing remains usable without them.

Model weights retain the licences and attribution obligations of their upstream projects. Review the linked model cards and licence files before distributing a modified build for a regulated or commercial use case.
