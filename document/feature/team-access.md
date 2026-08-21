# Team and access management

## Scope
- Owns the workspace team-access screen, current member role display, and invite entry point.
- Does not yet provide a full member directory, role editing, or member removal.

## Current behavior
- A dedicated `Team and access` navigation item opens the team-access route.
- The screen shows the signed-in member's current role and explains the current invite rules.
- Workspace owners can open the existing invite-code modal; members see that owner access is required.

## Architecture
- Entry component: `src/feature/team-access/TeamAccessManagement.tsx`.
- Route: `/team-access` in `src/router.tsx`.
- Workspace and member data come from `InventoryContext` through `InventoryWorkspace`.
- Invite creation continues to use `createWorkspaceInvite` through `WorkspaceInviteModal`.

## Important rules
- Only the workspace owner can create an invite code.
- Client-side disabled state is for user feedback; Firestore Security Rules remain the authorization boundary.
- The screen does not claim to show all members because the current context loads only the signed-in member.

## Files
- `src/feature/team-access/TeamAccessManagement.tsx` — team-access screen.
- `src/feature/shared-ui/WorkspaceNavigation.tsx` — navigation placement and active state.
- `src/feature/inventory/InventoryWorkspace.tsx` — view selection and invite modal orchestration.
- `src/router.tsx` — protected team-access route.

## Session log

### 2026-08-21 — Add team and access tab
- Changes: Added the dedicated Team and access management screen and route; moved Settings into a bottom administration group in the sidebar.
- Decisions: Reused the current invite flow and made the current-data limitation explicit until a member-list query exists.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Add a workspace member-list repository/query before presenting a full team directory or member-level actions.

### 2026-08-21 — ERP team-access visual refinement
- Changes: Reworked the team-access page with the ERP's compact administration header, neutral bordered cards, square status treatment, and direct operational labels.
- Decisions: Preserved the existing invite-code flow and owner-only rule; this remains a signed-in member view rather than a full member directory.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Add a member-list query before showing or editing all workspace members.

### 2026-08-21 — User table layout
- Changes: Reorganized the page into a compact Users table with Name, Email, and Edit columns alongside the Invite a team member action.
- Decisions: Edit remains visibly disabled because the current data layer only loads the signed-in member and has no member-edit action.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Implement a workspace member-list query and role-update action before enabling Edit.

### 2026-08-21 — Owner-managed user accounts and permissions
- Changes: Added an owner-only Add user modal for name, email/user ID, password, and a screen/action permission matrix. Added a persistent workspace member list and Edit flow for changing permissions or setting a new password.
- Decisions: Account creation and password changes use Firebase callable functions with the Admin SDK so the owner remains signed in. New users are attached directly to the current workspace and do not need invite codes.
- Validation: `npm run lint`, `npm --prefix functions run build`, and `npm run build`.
- Known issues / follow-up: Deploy the Functions and Firestore rules before using this in the hosted Firebase project.

### 2026-08-21 — Spark-compatible invite fallback
- Changes: Reverted new-user onboarding to the Firebase Spark-compatible invite-code flow. Owners generate a code; new users enter it during sign-up and are linked to the workspace automatically.
- Decisions: Removed the Cloud Functions account-creation dependency because the project is staying on the Spark plan. Password creation remains part of the new user's sign-up.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Owner-managed password changes and full member editing require an Admin SDK backend or Blaze plan.

### 2026-08-21 — Prevent workspace-ID misentry
- Changes: Added a provisioning guard that rejects values shaped like a workspace ID when no invite code is supplied, with a clear instruction to use the owner-generated invite code.
- Decisions: Workspace IDs are internal references, not join credentials. Existing workspace membership continues to require an active invite code.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Accounts already created in the wrong workspace require a deliberate owner migration or account cleanup; they are not moved automatically.

### 2026-08-21 — Fix invite join permission order
- Changes: Fixed invite sign-up so it no longer reads the workspace before the new member exists. It now uses the invite's workspace details, creates the member, and then reads the workspace.
- Decisions: The invite document is the pre-membership access point; normal workspace reads remain member-protected.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Test accounts created before this fix may need to be removed or migrated before retesting.

### 2026-08-21 — Lock sign-up to invited workspace
- Changes: When an invite code is entered, the workspace-name field is disabled and sign-up is treated exclusively as a join request.
- Decisions: Invite-based onboarding takes precedence over any existing profile workspace and cannot fall back to creating a new workspace.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: An invalid or expired code must be replaced by the workspace owner before sign-up can continue.

### 2026-08-21 — Load workspace member list and personal settings
- Changes: Team and access now loads all active workspace members from Firestore instead of showing only the signed-in member. Personal Settings remains visible to members; Team and access remains owner-controlled by default.
- Decisions: Member visibility and administration access are separate concerns. A member can use personal settings without managing other users.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Member editing remains disabled until a complete owner-managed permission editor is restored for the Spark-compatible invite flow.

### 2026-08-21 — Permission matrix editor
- Changes: Enabled the Edit button for owners on member rows and added a permission matrix modal for Inventory, Stock movements, Reports, Settings, and Team and access with Read, Write, and Delete controls.
- Decisions: Permission changes are saved directly to the selected member document with owner-only Firestore authorization; no Cloud Functions are required.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: New members start with the default permission set until an owner changes it.
