# Reports

## Scope
- Owns the monthly stock ledger view for folders and products.
- Does not change stock or create accounting records.

## Current behavior
- Users choose a folder and month.
- The report shows one column per day and lists each product's additions and deductions for that day.
- Data comes from the current workspace folders, items, and stock movement records.
- Export is shown as a future action and is not active yet.

## Architecture
- Entry component: `src/feature/reports/Reports.tsx`.
- Read-only data comes from `InventoryContext` through `InventoryWorkspace`.
- No new Firestore writes are performed by the report.

## Session log

### 2026-08-21 - Monthly stock ledger mock
- Changes: Added folder and month selectors and a horizontally scrollable day-by-day stock movement table.
- Decisions: Display additions with `+`, deductions with `-`, and keep product ID/name visible in the sticky first column.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Add a real export action after the report layout is approved.

### 2026-08-21 - Weekly report navigation
- Changes: Replaced the full-month view with a seven-day window, added previous/next week controls above the product table, and added workspace-scoped browser persistence for folder, month, and week.
- Decisions: The first visit selects the week containing the earliest activity for the selected folder and month; later visits restore the saved report position.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: The report still shows an inactive export placeholder until export requirements are finalized.

### 2026-08-21 - Lazy report activity loading
- Changes: Reports now request movement data only when the route is opened and expose a paginated Load more action for additional records.
- Decisions: The inventory list remains movement-free; collection-group movement reads use a workspace/date index and a 100-record page size.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Deploy `firestore.rules` and `firestore.indexes.json`; existing transactions are backfilled with `workspaceId` on the first activity request.

### 2026-08-21 - Existing movement compatibility
- Changes: Reports now receive the same compatibility-loaded activity data as the audit screen when older transaction records are not yet indexed.
- Decisions: Keep the report read-only and use the indexed query after Firestore deployment; do not load movement data with the inventory list.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: Deploy `firestore.rules` and `firestore.indexes.json` to enable the optimized paginated query.

### 2026-08-21 - Activity-based week selection
- Changes: Folder and month changes now select the week containing the earliest movement for that selection instead of resetting to week 1.
- Decisions: Saved report settings continue to restore a user's deliberate week choice on reload.
- Validation: `npm run lint` and `npm run build`.
- Known issues / follow-up: None.
