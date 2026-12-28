# Contributing

Thanks for helping improve SnapLab.

## Principles

- Keep editing client-side. Do not upload selected photos or add telemetry without an explicit product decision.
- Avoid API keys, paid services and runtime dependencies for core features.
- Preserve the original file; exports should create a new file.
- Keep the interface responsive and controls keyboard-accessible.
- Prefer small, focused changes that work on current desktop and mobile browsers.

## Local development

1. Clone the repository.
2. Use Node.js 20 or newer.
3. Serve the project over localhost for service-worker testing.
4. Run `npm test` before committing.

There is no compilation or bundling step. Keep local asset paths relative so GitHub Pages project hosting continues to work.

## Pull requests

- Explain the user problem and the change.
- Include manual test steps and browsers/devices tested.
- Update README or architecture docs when behavior changes.
- Do not commit API keys, private photos, credentials, or generated build output.
