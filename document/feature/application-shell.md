# Application shell

## Scope
- Owns the browser document metadata and the top-level application host.
- It does not own feature-specific inventory workflows or persistence.

## Current behavior
- The browser tab title is `Victor Inventory OS`.
- A compact red `V` on a white rounded background is used as the browser tab favicon.

## Architecture
- `index.html` provides the document head and mounts the React application.
- The favicon is defined in `src/assets/images/vee-favicon.svg`.

## Important rules
- Keep the browser title and favicon aligned with the current VEE application branding.
- Keep the favicon simple and legible at browser-tab size.

## Files
- `index.html` — document title, metadata, favicon, and React mount point.
- `src/assets/images/vee-favicon.svg` — compact browser-tab icon.

## Session log

### 2026-08-21 — Add VEE browser tab icon
- Changes: Added the supplied VEE logo as the HTML favicon.
- Decisions: Reused the existing PNG asset and kept the existing document title unchanged.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: The full supplied logo is scaled by the browser for favicon display.

### 2026-08-21 — Simplify browser tab icon
- Changes: Replaced the full logo favicon with a compact red `V` on a white rounded background.
- Decisions: Used a small SVG so the mark remains crisp and recognizable at tab size.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: None.
