# Paperless inventory workspace

## Scope
- Owns Firebase-backed authentication, workspace membership, folder-based inventory, item entry, stock additions/deductions, and movement history.
- Does not own production recipes, supplier records, sales orders, or accounting.

## Current behavior
- Users can sign in or create an account with Firebase email/password authentication.
- Users can also sign in or create an account through the enabled Google provider.
- A new account creates a Firestore workspace and owner membership. A sign-up invite code instead adds the account to the inviting workspace.
- Workspace owners can generate invite codes from the workspace header; invited users join through the sign-up form.
- Firebase Auth restores the signed-in session on refresh and protected routes wait for the initial auth state before rendering.
- The auth screen toggles between sign-in and sign-up modes, validating workspace access, email, password length, and password confirmation before submission.
- Invalid credentials, duplicate accounts, weak passwords, disabled accounts, rate limiting, popup errors, and network errors are translated into plain-language feedback.
- A new workspace starts empty with no folders, items, or movement history. Operators create the folders that match their own operation.
- Users can create, rename, and soft-delete empty folders. Each folder independently owns its inventory items.
- Users can add items with a name, product code, price per unit in BDT, unit, and opening quantity.
- Users can soft-delete inventory items after their balance reaches zero. Deleted items and their movement records are retained in Firestore but hidden from active inventory.
- Inventory search matches both item names and product codes.
- Add and deduct movements update the current balance and append a timestamped note with the user and resulting balance.
- Deductions greater than available stock are rejected without changing inventory.
- The Stock movements workspace provides a read-only daily audit grouped by date, with filters for date, folder, direction, and text search.
- Audit rows show whether stock came in or went out, item, folder, quantity, unit, balance after movement, note, timestamp, and operator.
- Inventory data is loaded from and written to `workspaces/{workspaceId}/folders/{folderId}/items/{itemId}`, with movement records under each item at `transactions/{transactionId}`; the active workspace is the tenant boundary.
- Logout returns to the auth screen. Firebase Auth persists the session, while workspace membership and inventory data persist in Firestore.

## Architecture
- Entry: `src/App.tsx`.
- Feature UI: `src/feature/authentication/AuthScreen.tsx`, `src/feature/inventory/InventoryWorkspace.tsx`, and focused components under `src/feature/inventory/`.
- Shared UI: `src/feature/shared-ui/VeeLogo.tsx`, `src/feature/shared-ui/WorkspaceNavigation.tsx`, and `src/feature/shared-ui/WorkspaceInviteModal.tsx`.
- State: `src/context/InventoryContext.tsx`, with Firebase Auth session state, workspace membership, and the active inventory snapshot held in a TanStack Query cache.
- Types: `src/types/index.ts`.
- Firestore repositories: `src/lib/firestore/inventory-repository.ts` and `src/lib/firestore/workspace-repository.ts`.
- Inventory rules: `src/lib/inventory/inventory-actions.ts` and `src/lib/inventory/inventory-types.ts`.
- New production workspaces are not seeded with folders, items, or transactions; inventory is created by operators and persisted in Firestore.
- Persistence: Firebase Auth sessions, user workspace profiles, workspace memberships, invite codes, folders, folder-linked items, and item-linked movement records are stored in Firebase.

## Important rules
- Folder names are unique, case-insensitively.
- Item names are unique within a folder, case-insensitively.
- Product codes are required and unique across all folders, case-insensitively; saved codes are normalized to uppercase.
- Prices per unit must be zero or greater and are displayed in BDT.
- Opening quantities may be zero or greater.
- Stock movement quantities must be greater than zero.
- A deduction cannot make a balance negative.
- Any active folder can be soft-deleted; its child inventory and movement records are soft-deleted with it.
- Items with remaining stock cannot be deleted.
- Deletes set `deletedAt` and `deletedBy`; client and Firestore rules do not hard-delete business records.
- Every successful non-zero opening balance, addition, or deduction creates a transaction record.
- Every inventory read and write must be performed under the active workspace membership.
- Every item document is stored under its folder document, and every movement document is stored under its item document.
- Only workspace owners can create invite codes; invite-code sign-up creates a member role rather than a second workspace.

## Files
- `src/App.tsx` — provider wiring and auth/workspace switch.
- `src/context/InventoryContext.tsx` — Firebase Auth lifecycle, workspace state, TanStack Query cache orchestration, and feature-facing action calls.
- `src/lib/firestore/inventory-repository.ts` — folder/item/transaction document paths, reads, writes, and legacy migration.
- `src/lib/firestore/workspace-repository.ts` — workspace/member bootstrap, profile linking, and invite persistence.
- `src/lib/inventory/inventory-actions.ts` — pure folder, item, stock movement, validation, and soft-delete rules.
- `src/feature/inventory/InventoryDialogs.tsx` — inventory-specific folder, item, movement, and confirmation dialogs.
- `src/feature/inventory/InventoryTable.tsx` — folder inventory table and item actions.
- `src/feature/inventory/StockMovementAudit.tsx` — movement filtering, audit display, CSV, and print UI.
- `src/feature/authentication/AuthScreen.tsx` — Firebase email/password and Google sign-in/sign-up UI.
- `src/feature/shared-ui/WorkspaceInviteModal.tsx` — owner invite-code generation and sharing UI.
- `src/lib/firebase.ts` — environment-driven Firebase app and Auth initialization.
- `src/feature/inventory/InventoryWorkspace.tsx` — route-level inventory composition and calls to inventory actions.
- `src/App.tsx` — TanStack Query client provider and router provider wiring.
- `src/router.tsx` — TanStack Router route definitions and authentication guards.
- `src/types/index.ts` — focused inventory contracts.
- `src/data/initialData.ts` — starter folders only; new workspaces begin with empty inventory and movement arrays.
- `firestore.rules` — tenant membership and workspace-scoped Firestore authorization rules.
- `firebase.json` — Firebase Hosting and Firestore rules/index configuration.

## Session log

### 2026-08-15 — Clean-slate paperless inventory app
- Changes: Replaced the ERP/storefront experience with mock auth and a focused inventory workspace. Added flat tabs, item entry, add/deduct stock actions, transaction history, duplicate-name validation, and negative-stock protection. Removed retired ERP feature source files and documentation.
- Decisions: Kept data in memory only; tabs are independent containers; items use only name, unit, and quantity; fixed demo credentials are used for the prototype.
- Validation: `npm run lint` and `npm run build` pass. Browser smoke check covered login, tab creation, item entry, add/deduct movements, negative-stock rejection, history, and logout.
- Known issues / follow-up: Backend authentication, persistence, transfers, barcode scanning, batch tracking, and production workflows are intentionally deferred.

### 2026-08-15 - Compact VEE ERP shell
- Changes: Added the supplied VEE Save & Safety logo as a transparent web asset. Reworked the workspace into a compact ERP layout with a persistent navy side menu, upcoming feature placeholders, tighter tables/cards, and the original VEE blue/navy/red/yellow palette.
- Decisions: Kept inventory behavior unchanged; the sidebar is navigation scaffolding for future modules and non-active items are explicitly marked Soon.
- Validation: Production build passes; TypeScript declaration added for the converted PNG asset. Browser visual verification remains part of this session handoff.
- Known issues / follow-up: The supplied PDF logo is rasterized for the browser at the current asset resolution; replace with an exported SVG when a vector web export is available.

### 2026-08-15 - Stock movement audit
- Changes: Promoted Stock movements from a sidebar placeholder to a read-only activity register. Added daily grouping, incoming/outgoing counts, date/tab/direction filters, search, balance-after values, and operator/note details.
- Decisions: Reused the existing transaction ledger so the audit remains consistent with Add and Deduct actions; quantity totals are shown per movement row because tabs can use different units.
- Validation: `npm run lint` and `npm run build` pass after the movement view was added.
- Known issues / follow-up: Exporting the audit, date-range selection, and server-backed audit retention remain future work.

### 2026-08-15 - Simplified ERP sign-in
- Changes: Replaced the split marketing-style authentication layout with a compact VEE Inventory ERP staff login card.
- Decisions: Kept the VEE logo, demo account helper, validation, and mock credentials while removing product-marketing copy and SaaS-style feature panels.
- Validation: `npm run lint` and `npm run build` pass after the authentication layout change.
- Known issues / follow-up: Authentication remains frontend-only and session data still resets on refresh.

### 2026-08-15 - Inventory table layout
- Changes: Replaced the stacked inventory item rows with a compact table showing product code, item name, price per unit, total stock value, total quantity, Add, Deduct, and history actions.
- Decisions: Total price is calculated as price per unit multiplied by current quantity; the table keeps a horizontal overflow fallback for narrow screens.
- Validation: `npm run lint` and `npm run build` pass after the table layout change.
- Known issues / follow-up: Column sorting, export, and bulk stock actions remain future work.

### 2026-08-15 - Softer split authentication screen
- Changes: Restored the two-part VEE authentication structure with a dark operational identity panel and a softer bone-colored sign-in panel.
- Decisions: Kept the compact ERP language while using warmer surfaces, rounded form edges, and a rounded outer shell to reduce glare and improve visual comfort.
- Validation: `npm run lint` and `npm run build` pass after the authentication visual update.
- Known issues / follow-up: Authentication remains frontend-only and session data still resets on refresh.

### 2026-08-15 - Minimal authentication copy and logo treatment
- Changes: Removed non-essential authentication copy and feature write-up, leaving only the VEE mark, sign-in form, and demo account helper. Removed the visible white logo tile by using a blend treatment against the surrounding surface.
- Decisions: Kept only text required to identify the ERP and complete sign-in; replaced the supplied white-background raster with a transparent-background logo asset while preserving the original mark and colors.
- Validation: `npm run lint` and `npm run build` pass after the minimal authentication update.
- Known issues / follow-up: An official SVG export would still provide the cleanest long-term logo asset.

### 2026-08-15 - Inventory overview
- Changes: Added Overview as the default workspace screen with total stock value, total quantity, folder count, and clickable per-folder cards.
- Decisions: Folder stock value is calculated as the sum of each item price per unit multiplied by its current quantity; opening a folder card takes the user directly to that inventory tab.
- Validation: `npm run lint` and `npm run build` pass after the overview screen was added.
- Known issues / follow-up: Trend charts, date-based valuation, and low-stock alerts remain future work.

### 2026-08-15 - Hide overview from navigation
- Changes: Removed Overview from the visible side menu and returned the default landing view to Inventory.
- Decisions: Kept the overview component available in code for later reuse without exposing it to operators until the information hierarchy is finalized.
- Validation: `npm run lint` and `npm run build` pass after navigation was reverted to Inventory first.
- Known issues / follow-up: Overview remains dormant and should not be treated as an active user-facing workflow.

### 2026-08-15 - Stock movement exports
- Changes: Added Excel-compatible CSV download and print-ready PDF export actions to Stock movements. Both exports use the current date, folder, direction, and search filters.
- Decisions: CSV is intentionally compatible with Excel without adding a new dependency; PDF uses the browser print dialog so operators can save the report as PDF.
- Validation: `npm run lint` and `npm run build` pass after export actions were added.
- Known issues / follow-up: Native `.xlsx` generation, scheduled exports, and server-side report storage remain future work.

### 2026-08-15 - Folder navigation arrows
- Changes: Added visible previous and next arrow controls around the horizontal folder selector. The controls update based on the available off-screen folders.
- Decisions: Kept folder cards directly clickable while adding arrows for operators who may not discover horizontal scrolling.
- Validation: `npm run lint` and `npm run build` pass after the folder navigation update.
- Known issues / follow-up: Folder search and folder grouping remain future improvements.

### 2026-08-15 - Product code and unit pricing
- Changes: Added product code and price-per-unit fields to inventory items, seeded demo values, and surfaced both values in the item list, item detail, and movement audit. Search now matches item names or product codes.
- Decisions: Product codes are globally unique and normalized to uppercase to make lookup reliable; prices are stored as numeric BDT values and do not affect stock movement quantities.
- Validation: `npm run lint` and `npm run build` are being run for this change.
- Known issues / follow-up: Editing an existing item’s code or price and barcode scanning remain future work.

### 2026-08-20 - TanStack Router navigation
- Changes: Added TanStack Router with routes for sign-in (`/`), Inventory (`/inventory`), and Stock movements (`/movements`). Updated sidebar navigation and successful login/logout flow to use route transitions.
- Decisions: Kept inventory tabs, selected folder state, filters, and modal workflows local to the inventory workspace; only top-level workspace views are URL-addressable.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Authentication and inventory data remain frontend-only and reset on refresh.

### 2026-08-20 - TanStack Form and Query integration
- Changes: Added TanStack Form for sign-in, tab, item, and stock-movement forms. Added TanStack Query as the client-side inventory snapshot cache and wired its provider through the application shell.
- Decisions: Kept domain actions in `InventoryContext`; Query owns the inventory snapshot cache while the context remains the feature-facing API. No backend or remote fetching was implied.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Query persistence, server synchronization, and async authentication remain future work.

### 2026-08-20 - shadcn controls and validated forms
- Changes: Added shared shadcn-style Button, Input, Label, Textarea, Select, Dialog, and form-feedback primitives. Migrated the inventory/auth controls, filters, action buttons, and modals to those primitives. Added field-level TanStack Form validation for sign-in, tab setup, item entry, and stock movements.
- Decisions: Kept the existing VEE visual tokens while centralizing control behavior and focus states in `src/components/ui/`. Audit date filtering uses the shadcn Select because it selects from recorded movement dates rather than entering an arbitrary date.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: A calendar date-range picker may be added when arbitrary date-range filtering is introduced.

### 2026-08-20 - Firebase environment scaffold
- Changes: Added `.env.example` with the Firebase Web SDK configuration keys required for Authentication and Firestore, plus optional Analytics and local emulator settings.
- Decisions: Real values belong in uncommitted `.env.local`; browser-visible Firebase config is not treated as a security boundary, so authorization will be implemented with Firebase Auth and Firestore Security Rules.
- Validation: Confirmed `.gitignore` ignores `.env*` while allowing `.env.example`.
- Known issues / follow-up: Firebase SDK initialization and authentication wiring will begin after the Firebase project is created.

### 2026-08-21 - Firebase Authentication wiring
- Changes: Installed the Firebase Web SDK, initialized Firebase Auth from Vite environment variables, replaced fixed demo credential checks with `signInWithEmailAndPassword`, added Firebase auth-state restoration, logout, protected-route readiness handling, and user-friendly Firebase error mapping.
- Decisions: Kept account creation outside this screen for now; users are provisioned through Firebase Authentication until an administrator/user-management workflow is added. Inventory records remain demo data in the TanStack Query cache.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Firestore inventory persistence, security rules, account creation, password reset, and administrator roles remain next steps.

### 2026-08-21 - Email and Google account access
- Changes: Added Firebase email/password account creation, password confirmation, Google popup sign-in, a sign-in/sign-up toggle, provider-specific loading states, and friendly duplicate-account, weak-password, popup, and provider error messages.
- Decisions: Google is available in both modes because Firebase creates a new account for a new Google identity and signs in returning users. Password reset and administrator roles remain separate follow-up workflows.
- Validation: `npm run lint` and `npm run build` pass.
- Known issues / follow-up: Firestore inventory persistence, security rules, password reset, and administrator roles remain next steps.

### 2026-08-21 - Google branded sign-in mark
- Changes: Replaced the placeholder Google letter with the official multicolor Google G mark as an inline SVG in the provider button.
- Decisions: Kept the logo local and vector-based so it remains sharp without an external image request.
- Validation: `npm run lint` and `npm run build` pass.
- Known issues / follow-up: Firestore inventory persistence, security rules, password reset, and administrator roles remain next steps.

### 2026-08-21 - Workspace multitenancy foundation
- Changes: Added Firestore initialization and emulator support, workspace and member contracts, user workspace bootstrap, workspace creation on account setup, invite-code joining, owner invite-code generation, tenant-scoped inventory persistence, Firestore configuration, and membership-based security rules.
- Decisions: New accounts create a workspace unless a valid invite code is supplied. The current product supports one active workspace per user; workspace switching and multiple memberships can be added later without changing the tenant-scoped document layout.
- Validation: `npm run lint` and `npm run build` pass; Firebase rules still need deployment to the configured project.
- Known issues / follow-up: Invite-code revocation/expiry, workspace switching, role management, password reset, and finer-grained inventory conflict handling remain next steps.

### 2026-08-21 - Default workspace permission fix
- Changes: Corrected the Firestore `/users/{uid}` rules so authenticated users can read their own profile before the default workspace bootstrap batch runs. Previously, the read rule incorrectly referenced `request.resource`, causing the permission error shown on the inventory route.
- Decisions: Kept profile creation/update validation separate from profile reads; the workspace and member writes remain protected by the tenant membership rules.
- Validation: `npm run lint`, `npm run build`, and Firebase configuration JSON validation pass.
- Known issues / follow-up: The corrected rules must be deployed to the Firebase project before the running app can use them.

### 2026-08-21 - Authenticated write boundary clarification
- Changes: Made the authentication-token check explicit with `request.auth.uid != null` while retaining per-user profile and per-workspace membership checks.
- Decisions: Did not add a global `allow write: if request.auth != null` rule because it would allow any signed-in user to modify another tenant's data.
- Validation: Firestore rules reviewed; the rule file still needs deployment to the Firebase project.
- Known issues / follow-up: Add role-specific permissions as workspace administration expands.

### 2026-08-21 - Fresh workspace data and soft deletion
- Changes: Removed seeded mock items and transactions, kept only the four starter folders, added a migration that soft-deletes legacy mock IDs already stored in Firestore, added `deletedAt`/`deletedBy` fields to business records, added soft-delete actions for folders and zero-balance items, replaced browser confirmation with shadcn confirmation dialogs, and disabled hard deletes in Firestore rules.
- Decisions: Deleted folders, items, and their movement records remain recoverable in Firestore but are excluded from active inventory and audit views. Items must reach zero balance before deletion, and at least one active folder must remain.
- Validation: `npm run lint` and `npm run build` pass; Firestore rules require deployment.
- Known issues / follow-up: A restore flow and an administrator recycle bin can be added later.

### 2026-08-21 - Hierarchical Firestore inventory structure
- Changes: Replaced the single inventory snapshot as the canonical data source with `workspaces/{workspaceId}/folders/{folderId}`, nested `items/{itemId}`, and nested `transactions/{transactionId}` documents. Added one-time migration from the legacy snapshot document and parent-link validation in Firestore rules.
- Decisions: The legacy `inventory/state` document is retained only as a soft-migrated recovery record; all new reads and writes use the folder/item hierarchy.
- Validation: `npm run lint` passes; production build and Firestore rules deployment remain part of final validation.
- Known issues / follow-up: Real-time listeners and per-item conflict resolution can be added after the hierarchy is verified against live data.

### 2026-08-21 - Backward-compatible workspace membership rules
- Changes: Fixed the membership authorization regression caused by adding `deletedAt`; memberships created before soft deletion now remain active when the field is absent.
- Decisions: Treat a missing `deletedAt` as active for legacy workspace, member, and invite records; newly written records continue to include `deletedAt: null`.
- Validation: `npm run lint`, `npm run build`, and Firebase configuration JSON validation pass.
- Known issues / follow-up: The corrected Firestore rules must be deployed before the running app can restore existing workspace links.

### 2026-08-21 - Inventory repository and UI decomposition
- Changes: Removed inventory starter-folder seeding for new workspaces; extracted Firestore reads/writes into `src/lib/firestore/`, extracted inventory validation and soft-delete transitions into `src/lib/inventory/`, and split the inventory screen into navigation, table, audit, and dialog/form components.
- Decisions: New workspaces begin with no folders and show a guided first-folder empty state. Existing Firestore records are preserved and remain recoverable through soft deletion; no unspecified workspace was hard-deleted.
- Validation: `npm run lint` passes. Production build and browser verification are the remaining checks for this session.
- Known issues / follow-up: Existing folders from an older workspace are intentionally not auto-removed; use the visible Delete folder action when a scoped reset is desired. Firestore rules still need deployment to the Firebase project.

### 2026-08-21 - Feature and shared UI boundaries
- Changes: Removed the `inventory-app` catch-all directory. Authentication now lives under `feature/authentication`, inventory-specific screens under `feature/inventory`, shared workspace navigation/branding/invite UI under `feature/shared-ui`, and display formatters under `lib/inventory`.
- Decisions: Shared UI is reserved for reusable workspace-level compositions; inventory dialogs, tables, and audit views remain inventory-owned.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Keep new navigation and reusable workspace components out of feature-owned folders.

### 2026-08-21 - Production data context and legacy starter cleanup
- Changes: Renamed the live Firebase user contract from `DemoUser` to `AuthenticatedUser`, updated project guidance from demonstration language to production Firebase/Firestore language, and added a migration that soft-deletes the four legacy starter folder IDs from both hierarchical and legacy snapshot storage.
- Decisions: Historical session-log entries retain their original wording for auditability; current behavior and implementation use production terminology. Legacy starter records are preserved with `deletedAt` rather than hard-deleted.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Reload the running workspace once so the migration can run against the current Firestore data. Firestore rules still need deployment to the Firebase project.

### 2026-08-21 - Inventory header alignment
- Changes: Added a compact inventory page header matching the reference layout, moved the primary new-folder action to the header, changed folder navigation to bordered folder cards with item counts, and removed the redundant summary-card row.
- Decisions: Kept inventory operations and search in the table section below the folder strip so the page hierarchy is header, folder context, then working inventory.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Folder cards remain horizontally scrollable on narrow screens.

### 2026-08-21 - Folder strip overflow controls
- Changes: Added scroll-aware previous and next arrows to the folder-card strip. The controls update when the strip is scrolled or the viewport is resized.
- Decisions: Arrows use accessible shadcn `Button` controls and appear only when the folder cards exceed the available width.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: None.

### 2026-08-21 - Persistent folder strip arrows
- Changes: Kept the previous and next arrows visible even when all folder cards fit in the strip.
- Decisions: The arrows remain present for consistent navigation; each arrow is disabled and visually muted when there is no content in that direction.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: None.

### 2026-08-21 - One-decimal stock quantities
- Changes: Standardized displayed quantities to one decimal place and constrained opening, add, and deduct quantity inputs to one decimal digit.
- Decisions: Quantity changes are rounded to one decimal place before balances and movement records are saved, preventing values such as `5.001` and floating-point drift.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: None.

### 2026-08-21 - Friendly units and quantity rules
- Changes: Replaced the free-text unit field with a plain-language unit dropdown covering pieces, boxes, packs, sets, kilograms, grams, meters, liters, and feet.
- Decisions: Whole-count units accept whole numbers; measured units accept one decimal place. Existing saved units remain supported through the unit-rule fallback.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Add more business-specific units to the dropdown as inventory requirements expand.

### 2026-08-21 - Edit product details
- Changes: Added an Edit action to inventory rows for changing item name, Product ID, unit, and price per unit without changing stock balance or movement history.
- Decisions: Product IDs remain unique across active inventory items; changing a unit preserves the current balance while applying the new unit's whole-number or decimal rule.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Price history is not yet recorded as a separate audit event; current movement history remains unchanged when the price is edited.

### 2026-08-21 - Simplified item row actions
- Changes: Removed the three-dot overflow action from inventory rows and kept the labeled Edit button.
- Decisions: Keep editing immediately visible for non-technical operators and avoid an extra hidden action menu.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Item details and movement history remain available by selecting the product ID or item name.

### 2026-08-21 - Delete item from edit flow
- Changes: Added a visible Delete item action to the Edit item modal. It opens the existing confirmation dialog and uses the existing soft-delete action.
- Decisions: Keep deletion separate from Save changes and require the existing zero-stock business rule before an item can be deleted.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Deleted items remain recoverable in Firestore as soft-deleted records but are hidden from active inventory views.

### 2026-08-21 - Inventory read and write optimization
- Changes: Inventory loading now reads folders and items without recursively loading movement history. Movement records are loaded lazily through a paginated collection-group query. Inventory mutations persist only changed documents instead of rewriting the full workspace snapshot.
- Decisions: Existing transaction documents receive a one-time `workspaceId` backfill when movement data is first requested; new transactions always include the workspace ID. Movement history is paginated at 100 records per request.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Deploy the updated Firestore rules and composite index before using paginated movement queries in the hosted Firebase project.

### 2026-08-21 - Existing movement compatibility
- Changes: Added a nested-collection compatibility loader when the indexed collection-group query is unavailable, and surfaced activity-loading errors on the stock movements screen.
- Decisions: The indexed, workspace-scoped query remains the production path; the compatibility path prevents older workspaces from appearing empty while rules/index deployment is pending.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Deploy `firestore.rules` and `firestore.indexes.json` so hosted workspaces use the lower-read paginated path.

### 2026-08-21 - Workspace administration navigation
- Changes: Added Team and access management as a protected workspace view and kept Settings available in the bottom administration group.
- Decisions: The inventory workspace continues to orchestrate top-level views and the existing invite modal; team-access UI owns its presentation.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Team access currently displays the signed-in member because the context does not yet load a full member list.

### 2026-08-21 - Permission-aware delete controls
- Changes: Folder deletion, item deletion from the edit dialog, and item deletion from the detail dialog are now shown only when the signed-in member has the inventory delete permission. Delete handlers also reject unauthorized requests before opening confirmation dialogs.
- Decisions: Edit and stock movement actions remain available independently; Firestore rules remain the final enforcement layer for soft-delete writes.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Existing sessions may need to reload after an owner changes a member's permissions so the current permission document is refreshed.

### 2026-08-21 - Restore shared Dhaka Warehouse data
- Changes: Removed the migration behavior that repeatedly soft-deleted the legacy Dhaka Warehouse folder on fresh loads. Added a one-time targeted restore for the existing Dhaka Warehouse folder, its nested items, and their movement records, preserving the records while clearing only the accidental soft-delete markers.
- Decisions: The restore is marked on the folder with `restoreMigrationVersion: 1`, so a future intentional delete is not automatically undone. Other legacy mock-record cleanup remains unchanged.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: The signed-in user must have inventory write access for the one-time restore to complete; the owner can reload once to perform it if a member cannot.

### 2026-08-21 - Robust folder restore and item entry
- Changes: The Dhaka Warehouse repair now finds the folder by name instead of assuming a legacy document ID. Item creation now submits against the currently active folder record, preventing stale selection IDs from producing a misleading valid-folder error.
- Decisions: A missing active folder is reported in plain language as “Choose a folder before adding an item.”
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: The owner or a member with inventory write access must reload once after this version is running so the one-time restore can complete.

### 2026-08-21 - Restore requested folder record
- Changes: Added the exact folder ID `folder-1787306273030-s7n4g` to the one-time recovery path so its folder, items, and movement records are restored even if the folder name differs.
- Decisions: Recovery version 2 runs once and then stops, allowing future intentional deletion of the restored folder.
- Validation: Pending final lint/build after the recovery identifier update.
- Known issues / follow-up: Reload once as the owner or another member with inventory write access, then reload the other accounts.

### 2026-08-21 - Firestore-authoritative 10-second cache
- Changes: Removed all browser-storage persistence, removed the temporary folder recovery migration, and changed TanStack Query to a 10-second in-memory cache. Successful folder, item, edit, stock, movement, and soft-delete writes now invalidate the workspace inventory and activity queries after Firestore confirms the write. Failed writes roll back the optimistic cache.
- Decisions: Firestore is the only durable source of inventory data. An already-migrated legacy inventory document cannot recreate folders after the active folders collection is cleared. Report selections now reset with the page instead of being stored in the browser.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Existing browser storage from older builds is ignored because the application no longer reads it; users do not need to clear it for correctness.

### 2026-08-21 - Concurrent stock movement safety
- Changes: Add and Deduct now use a Firestore transaction that reads the latest server balance, updates the item, and creates a movement containing `balanceBefore` and `balanceAfter` as one atomic operation. The movement form waits for confirmation, disables repeat submission, and validates available stock against the server value instead of the cached display value.
- Decisions: TanStack Query quantities are display-only. Firestore transaction retries provide cross-device concurrency control; a final contention failure asks the operator to try again. Firestore rules validate that new movement arithmetic matches the item balance written in the same atomic operation.
- Validation: `npm run lint` and `npm run build`. Firebase CLI was not available locally, so the updated rules must be validated by the emulator or during the normal rules deployment workflow.
- Known issues / follow-up: Deploy `firestore.rules` before using the transaction flow against the hosted project.

### 2026-08-21 - Beta data-integrity hardening
- Changes: Product edits now persist only metadata fields and preserve the server quantity. Movement writes use server timestamps, item updates carry the movement ID, Firestore rules reject arbitrary quantity changes, and movement records are immutable except for authorized migration or soft-delete updates.
- Decisions: The client balance is display-only; Firestore is authoritative for both balance and movement ordering.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Deploy and emulator-test `firestore.rules` before beta. The Firebase CLI is not installed in this workspace, so rules syntax and multi-user contention still require the project’s Firebase tooling.

### 2026-08-21 - Live inventory synchronization
- Changes: Added a Firestore `onSnapshot` subscription for workspace folders and each folder's items. TanStack Query now receives live folder/item updates and the inventory query no longer relies on a ten-second stale window or focus-based refetching.
- Decisions: Keep movement history out of the inventory subscription. Reports and Stock movements continue to use explicit paginated reads with short-lived caching, while Add and Deduct remain protected by server-side Firestore transactions.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Verify multi-user listener updates against the Firebase emulator and hosted project after deploying the latest rules and indexes.
