# Security Policy

## Supported versions

Security fixes are intended for the latest version on the `main` branch. Older snapshots may not receive updates.

## Reporting a vulnerability

Please do not publish exploitable security details in a public issue. Use GitHub's **Report a vulnerability** option (private vulnerability reporting / security advisory) for this repository when it is available. If that option is unavailable, contact the repository owner privately through GitHub and provide a concise description and reproduction steps.

Please allow time for investigation and a fix before public disclosure. Do not include real users' images, credentials, tokens or other private data in a report.

## Security and privacy design

- SnapLab is a static, browser-based application with no app backend and no API credentials.
- Never add photo uploads without a clear user-facing explanation and explicit user action.
- Do not commit API keys, tokens, credentials or private user images.
- Treat file names, image metadata and imported content as untrusted input.
- Keep service-worker caching limited to static application assets.
- Report suspected supply-chain or workflow vulnerabilities as security issues, not public exploit demonstrations.
