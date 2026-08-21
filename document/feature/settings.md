# Settings

## Scope
- Owns workspace-level settings and notification presentation.
- Team membership and invite access are owned by `team-access`.
- Does not yet change workspace data or authentication settings.

## Current behavior
- Shows the current workspace name, notification placeholder, and security information.
- Team roles and invite access are available in Team and access management.
- Other controls are intentionally presented as future settings.

## Architecture
- Entry component: `src/feature/settings/Settings.tsx`.
- Workspace and member data come from `InventoryContext` through `InventoryWorkspace`.

## Session log

### 2026-08-21 - Settings and team access navigation
- Changes: Kept Settings focused on workspace details, notifications, and security; moved team access to its own navigation route.
- Decisions: Use direct non-technical labels and clearly mark unfinished controls.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Add workspace name editing and notification preferences when those actions are defined.

### 2026-08-21 - Profile-focused settings layout
- Changes: Reworked Settings to use a left account-controls menu and a focused My Profile panel inspired by the provided reference. Kept Notifications, Security, and Workspaces as clearly inactive placeholders.
- Decisions: Display the authenticated user's name and email as read-only details; profile editing and photo upload are intentionally not implemented yet.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Add profile update actions only when the corresponding Firebase user/profile fields are defined.

### 2026-08-21 - ERP settings visual refinement
- Changes: Reworked the profile page to use the ERP's compact neutral surfaces, square borders, blue operational accents, and workspace-administration language.
- Decisions: Used the reference only for the settings information hierarchy; removed its CRM-style gradient banner, oversized rounded cards, and promotional profile treatment.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Profile fields remain read-only until profile update behavior is implemented.
