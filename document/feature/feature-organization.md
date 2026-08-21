# Feature organization

## Scope
- Owns the repository convention for the production inventory application.
- Keeps authentication under `src/feature/authentication/`, inventory under `src/feature/inventory/`, reusable workspace UI under `src/feature/shared-ui/`, shared state in `src/context/`, and contracts/repositories/actions in their dedicated modules.

## Current behavior
- The user-facing app consists of Firebase authentication and the Firestore-backed inventory workspace.
- The retired storefront, sales, billing, accounting, reporting, and ERP navigation modules have been removed from the source tree.

## Architecture
- Entry: `src/App.tsx`.
- Authentication feature: `src/feature/authentication/`.
- Inventory feature: `src/feature/inventory/`.
- Team and access feature: `src/feature/team-access/`.
- Shared UI: `src/feature/shared-ui/`.
- State root: `src/context/InventoryContext.tsx`.
- Documentation root: `document/feature/`.

## Important rules
- Keep inventory-specific UI under `src/feature/inventory/`.
- Keep reusable navigation, branding, and workspace compositions under `src/feature/shared-ui/`.
- Keep Firestore calls in `src/lib/firestore/*.ts` and inventory mutations in `src/lib/inventory/*.ts`; the context only orchestrates React state and calls these modules.
- Keep entity definitions in `src/types/index.ts`; inventory has no seed records.
- Update `document/feature/inventory.md` after future inventory work.

## Files
- `src/App.tsx` — application entry and auth/workspace composition.
- `src/feature/authentication/AuthScreen.tsx` — authentication screen.
- `src/feature/inventory/` — inventory route screens and feature-specific UI.
- `src/feature/shared-ui/` — reusable navigation, branding, and workspace UI.
- `src/context/InventoryContext.tsx` — shared auth/query state and action orchestration.
- `document/feature/inventory.md` — feature behavior and session log.

## Session log

### 2026-08-15 — Reset feature boundaries
- Changes: Replaced the previous multi-module ERP feature map with the focused inventory application boundary.
- Decisions: Retired unrelated feature docs along with their removed source modules so documentation matches the clean-slate runtime.
- Validation: Final lint and production build are required before handoff.
- Known issues / follow-up: None beyond the intentionally deferred inventory capabilities documented in `inventory.md`.

### 2026-08-21 — Separate authentication, inventory, and shared UI boundaries
- Changes: Moved authentication to `src/feature/authentication/`, inventory screens/components to `src/feature/inventory/`, reusable workspace navigation/branding/invite UI to `src/feature/shared-ui/`, and inventory formatters to `src/lib/inventory/`.
- Decisions: `inventory-app` is no longer a catch-all feature directory. Feature-specific UI stays with its feature; navigation and workspace compositions shared across screens stay in `shared-ui`.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Additional cross-feature components should follow the same shared-ui boundary.

### 2026-08-21 — Add team and access feature boundary
- Changes: Added the protected Team and access management route and placed its screen under `src/feature/team-access/`; moved Settings into the bottom workspace-administration navigation group.
- Decisions: Keep team access separate from general workspace settings while reusing the existing invite modal and context action.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Add a member-list query before expanding the screen to full member administration.
