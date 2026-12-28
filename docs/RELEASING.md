# Release Guide

1. Start from a clean, up-to-date `main` branch.
2. Review the changes and update `CHANGELOG.md`.
3. Update the version in `package.json` when the change warrants a version bump.
4. Run `npm test` locally.
5. Complete the relevant checks in [TESTING.md](TESTING.md), and record which devices were actually tested.
6. Commit the release changes and push to `main`.
7. Confirm the Project quality and CodeQL workflows finish successfully.
8. Confirm the GitHub Pages deployment has completed and open the live app.
9. Create a Git tag and GitHub Release for the exact commit only after the checks above pass. Summarize user-visible changes and known limitations.

Do not describe a release as browser-tested unless the manual checks were completed. Do not attach source photos or credentials to a release.
