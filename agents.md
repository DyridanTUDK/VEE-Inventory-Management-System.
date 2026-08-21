# Agent Guide: Victor Electrical ERP

## Purpose

This file is the working agreement for agents and contributors in this repository. Read it before changing code. Keep implementation modular by business feature, preserve existing production data and migrations, and update the relevant feature document after every work session.

## Project snapshot

- Product: a browser-based B2B electrical-products inventory and ERP application for Victor Electrical.
- Runtime: Vite, React 19, TypeScript, Tailwind CSS v4, Lucide icons, Motion, and Recharts.
- Entry point: `src/main.tsx` -> `src/App.tsx`.
- State model: `src/context/InventoryContext.tsx` owns React state/query orchestration and exposes feature actions; domain rules live in TypeScript modules.
- Persistence: Firebase Authentication and Firestore. Firestore access is isolated in `src/lib/firestore/` repositories.
- Seed data: inventory has no seeded folders, items, or transactions; new workspaces start empty.
- Domain contracts: `src/types/index.ts`.
- Navigation: `src/App.tsx`, `src/feature/application-shell/Header.tsx`, and `src/feature/application-shell/Sidebar.tsx` use string tab IDs rather than a router.
- Current feature documentation status: feature docs should live under `document/feature/`; create or update them as work is completed. Do not claim behavior is documented until the file exists.

## UI/UX guide: non-technical ERP first

The primary user is an operations staff member recording stock during a busy workday, not a software buyer or a technical administrator. Every screen should help that person complete the next physical business action quickly and confidently.

### Priority order

When design decisions compete, use this order:

1. **Task completion** — Make the main action obvious and available without unnecessary navigation. For inventory, this means finding an item, entering stock, adding stock, deducting stock, and checking movement history.
2. **Clarity** — Use familiar business words, visible labels, plain-language instructions, and explicit results. Users should understand what happened without interpreting icons or technical terms.
3. **Error prevention** — Ask for the information needed to keep records correct, validate before saving, prevent impossible actions such as negative stock, and explain how to fix an error.
4. **Speed for repeated work** — Keep forms short, preserve useful context, make search prominent, support keyboard-friendly controls, and keep common actions close to the relevant row or item.
5. **Auditability** — Show who changed stock, when it changed, the note/reason, and the balance after the movement. Important business facts must not be hidden behind decorative interactions.
6. **Consistency** — Reuse the same labels, button meanings, spacing, colors, form patterns, and confirmation behavior across features.
7. **Responsive access** — Keep the workflow usable on smaller screens and lower-resolution office laptops. Reflow content before adding horizontal scrolling; preserve access to the primary action.
8. **Visual polish** — Branding and visual refinement matter, but they must never compete with operational clarity or make the ERP feel like a marketing site.

### Product and language rules

- Treat this as an ERP and daily operations tool, not a SaaS landing page. Avoid hero sections, promotional slogans, feature marketing panels, “unlock,” “discover,” “powerful platform,” and similar product-marketing copy inside the application.
- Use direct labels: `Enter inventory`, `Add stock`, `Deduct stock`, `Stock movements`, `Save item`, `Cancel`, `Delete`, and `Search items`.
- Prefer the user’s business language over implementation language. Say “stock came in,” “stock went out,” “balance,” “unit,” “product code,” and “reason/note”; avoid “mutation,” “payload,” “entity,” “workflow state,” and “CRUD.”
- Use sentence case for headings and buttons. Reserve uppercase text for small section labels and status badges.
- Never make an icon the only way to understand a destructive or important action. Pair icons with text, labels, or accessible names.
- Use specific empty states that tell the user what to do next, such as `This tab is ready for inventory` and `Enter your first item`.
- Keep environment, deployment, and operational notices small and factual. Do not add prototype disclaimers to production workflows.

### Layout and density rules

- Favor compact ERP layouts: persistent navigation, practical cards, dense item tables, and short vertical distances. Avoid large unused panels and excessive rounded containers.
- Keep the page title, current context, search, and primary action visible near the top of the working area.
- Use a clear hierarchy: page title, current tab/module, summary facts, then the working list or form.
- Keep related values together. For an inventory item, show name, product code, price, unit, and quantity in the same working context.
- Use whitespace to separate tasks, not to create empty decoration. A user should see the operational content without excessive scrolling on a normal laptop viewport.
- Preserve the VEE visual language: navy structure, VEE blue for primary actions, red/orange for warnings or deductions, gold only as a restrained brand accent, warm neutral surfaces, and the supplied VEE logo.

### Forms, actions, and feedback

- Put the field label above the input and use examples only as supporting guidance. Do not rely on placeholder text as the label.
- Keep forms focused on the minimum information required to complete the task. Group fields in business order: identify the item, provide quantity/details, then save.
- Use numeric inputs with sensible minimums and steps. Show units and currency next to the value so users do not have to infer them.
- Make the primary submit action explicit and consistent. Keep `Cancel` nearby and visually secondary.
- Show validation beside or above the relevant form, in plain language. Preserve entered values when a submission fails.
- Confirm destructive actions and explain the business rule when an action is blocked, such as why a tab containing inventory cannot be deleted.
- After a successful action, show the resulting state immediately: updated quantity, saved item, new movement record, or a concise success message.
- Avoid hidden hover-only actions for essential work. Add and Deduct should remain visible on inventory rows and in item detail.
- Use color as reinforcement, not the only signal. Pair incoming/outgoing colors with words and icons; maintain readable contrast.
- Use shadcn/ui primitives from `src/components/ui/` for every user-facing control. Do not add raw `<input>`, `<select>`, `<textarea>`, `<button>`, or hand-built dialogs in feature screens; extend or add a shadcn-style primitive when a control is missing.
- Use TanStack Form for every form and modal submission. Add field-level validation, show the relevant `FormMessage`, preserve entered values on failure, and keep domain-action errors visible when business rules reject a submission.
- Use shadcn-style date controls for date entry and filtering. Keep date values explicit and accessible; do not rely on placeholder-only date fields.

### Navigation and information architecture

- Keep the side menu for current modules and clearly marked upcoming features, but do not make future placeholders look operational.
- Make the active module and current tab obvious at all times.
- Prefer one working screen with local tabs, filters, and modals over deep layers of navigation for routine stock tasks.
- Preserve context when opening a modal or detail view: show the tab, item name, product code, unit, and current balance.
- Search should be easy to find and should search the fields users naturally know, including item name and product code.

### UX review checklist

Before considering a UI complete, verify:

- Can a first-time non-technical user identify the next action within a few seconds?
- Can a regular operator finish the common task without visiting unrelated modules?
- Are quantities, units, prices, product codes, and movement direction unambiguous?
- Does every failed action explain what went wrong and how to correct it?
- Are add, deduct, save, cancel, and delete actions clearly labeled and accessible by keyboard?
- Does the screen remain practical at laptop and narrow mobile widths?
- Does the UI look like a working VEE ERP screen rather than a SaaS marketing page?

## Repository structure

```text
.
├── assets/                         # Top-level project assets
├── src/
│   ├── App.tsx                     # App shell, active tab, page composition
│   ├── main.tsx                    # React root and global CSS import
│   ├── index.css                   # Tailwind import, fonts, global styling
│   ├── types/index.ts              # Shared domain types and status unions
│   ├── data/initialData.ts         # Retained data boundary; inventory is not seeded
│   ├── context/InventoryContext.tsx # React state, auth lifecycle, query cache, feature action orchestration
│   ├── lib/firestore/              # Firestore repositories and document hierarchy access
│   ├── lib/inventory/              # Pure inventory contracts and business actions
│   ├── feature/
│   │   ├── application-shell/     # App-level navigation and shell behavior
│   │   ├── authentication/       # Sign-in and sign-up screens
│   │   ├── storefront/             # B2B catalog and dealer ordering
│   │   ├── sales-orders/           # Order approval workflow
│   │   ├── billing-delivery/       # Invoices and factory challans
│   │   ├── inventory/              # Inventory route screens and inventory-specific UI
│   │   ├── accounts-receivable/    # Collections and customer ledgers
│   │   ├── accounts-payable/       # Supplier bills and settlements
│   │   ├── master-data/             # Products, customers, and reference data
│   │   ├── executive-analytics/    # Reports and charts
│   │   ├── shared-ui/              # Reusable navigation, branding, workspace, and control compositions
│   │   └── document-printing/      # Invoice, challan, and ledger print layouts
├── index.html                      # HTML host
├── package.json                    # Scripts and dependencies
├── tsconfig.json                   # TypeScript configuration and `@/*` alias
└── vite.config.ts                  # Vite, React, Tailwind, and dev-server config
```

## Feature map

Treat each row as a modular feature boundary. A feature may use shared types and context actions, but avoid putting feature-specific UI or business rules into unrelated modules.

| Feature | Primary files | Responsibilities | Main shared state/actions |
| --- | --- | --- | --- |
| Application shell and navigation | `src/App.tsx`, `src/feature/application-shell/Header.tsx`, `src/feature/application-shell/Sidebar.tsx` | Active tab selection, storefront/ERP modes, responsive sidebar, role/reset controls | `currentUser`, `setCurrentUserRole`, `resetData` |
| B2B storefront and ordering | `src/feature/storefront/Storefront.tsx` | Product browsing, category/search filters, pricing tiers, dealer/warehouse selection, cart, order submission | `products`, `categories`, `dealers`, `warehouses`, `createSalesOrder` |
| Sales order workflow | `src/feature/sales-orders/SalesOrders.tsx` | Order list/filtering, acknowledgement, approval, rejection, invoice transition | `orders`, `acknowledgeSalesOrder`, `approveSalesOrder`, `rejectSalesOrder`, `createInvoiceFromOrder` |
| Billing and delivery | `src/feature/billing-delivery/BillingInvoices.tsx`, `src/feature/document-printing/PrintModal.tsx` | Invoice list, delivery challans, transport details, delivery confirmation, printable documents | `invoices`, `challans`, `createDeliveryChallan`, `confirmChallanDelivery` |
| Inventory workspace | `src/feature/inventory/InventoryWorkspace.tsx`, `src/feature/inventory/*` | Folder-specific inventory screens, item entry, stock additions/deductions, soft deletion, movement audit | `tabs`, `items`, `transactions`, folder/item/stock actions from `InventoryContext` |
| Authentication | `src/feature/authentication/AuthScreen.tsx` | Email/password and Google sign-in/sign-up UI | Firebase Auth actions from `InventoryContext` |
| Shared workspace UI | `src/feature/shared-ui/*` | Reusable workspace navigation, branding, invite modal, and cross-feature UI compositions | Workspace/user context values and callbacks |
| Accounts receivable | `src/feature/accounts-receivable/AccountsReceivable.tsx`, `src/feature/document-printing/PrintModal.tsx` | Customer collections, payment acknowledgement/clearing, customer ledger, credit reporting | `arPayments`, `dealers`, `bankAccounts`, `recordARPayment`, `acknowledgeARPayment`, `clearARPayment`, `getCustomerLedger` |
| Accounts payable | `src/feature/accounts-payable/AccountsPayable.tsx` | Supplier bills, approval, supplier payments, supplier ledger | `apPayables`, `apPayments`, `suppliers`, `bankAccounts`, `createAPPayable`, `approveAPPayable`, `executeAPPayment`, `getSupplierLedger` |
| Master data | `src/feature/master-data/MasterData.tsx` | Products, pricing, dealers, warehouses, salespeople, suppliers, raw materials, bank accounts | `products`, `dealers`, `stock`, and corresponding add/update actions |
| Executive analytics | `src/feature/executive-analytics/ExecutiveReports.tsx` | Sales, receivables, stock valuation, and chart-based executive summaries | Read-only projections from ERP context collections |
| Shared presentation and styling | `src/feature/shared-ui/*`, `src/index.css` | Branding, reusable visual components, typography, colors, utility styling | No feature-owned business state |
| Document printing | `src/feature/document-printing/PrintModal.tsx` | Reusable invoice, challan, and ledger print layouts | Read-only document data from feature workflows |
| Domain/state infrastructure | `src/types/index.ts`, `src/context/InventoryContext.tsx`, `src/lib/inventory/*`, `src/lib/firestore/*` | Type contracts, pure inventory rules, Firebase Auth lifecycle, TanStack Query cache, Firestore persistence | Inventory UI depends on this layer |

## Domain workflows

The current cross-feature flow is:

```text
Storefront cart
  -> create sales order
  -> pending acknowledgement
  -> acknowledged / approved / rejected
  -> invoice generated
  -> delivery challan generated
  -> delivery confirmed

Customer payment
  -> AR payment recorded
  -> acknowledged
  -> cleared
  -> customer ledger reflects collection

Supplier bill
  -> AP payable created
  -> approved
  -> supplier payment executed
  -> supplier ledger reflects settlement
```

When changing a status or inventory transition, inspect both the UI feature and the matching pure action in `src/lib/inventory/`. Update the relevant type contract, Firestore repository, context API, and feature documentation together when the contract changes.

## Modularity rules

1. Keep all feature-owned files under `src/feature/{feature_name}/`. Put genuinely reusable visual components in `src/feature/shared-ui/` and printing in `src/feature/document-printing/`.
2. Keep React state and feature-facing action orchestration in the context, but keep all Firestore calls in `src/lib/firestore/*.ts` and business validation/mutations in `src/lib/inventory/*.ts`. TSX files may call context/service functions, but must not contain Firestore paths, Firestore SDK calls, or domain mutation rules.
3. Keep entity and status definitions in `src/types/index.ts`. Prefer existing types over inline object shapes.
4. Do not add demo records to production feature screens. Inventory starts empty for new workspaces and is loaded from Firestore; test fixtures must be isolated from the production data path.
5. A new feature should normally have its own directory and component, an explicit route or navigation entry, relevant context/service actions, and a feature doc.
6. If a feature grows beyond one page component, split it into focused components inside the same `src/feature/{feature_name}/` directory before adding more conditional UI to the page. Dialogs/forms, tables, navigation, and audit/report views should not accumulate in one TSX file.
7. Avoid unrelated refactors while implementing a feature. Preserve existing Firestore compatibility unless a migration/reset plan is documented.
8. Use the existing visual language: Tailwind utility classes, the established warm neutral palette, existing typography, Lucide icons, and the current component patterns.
9. Keep print-specific markup in `PrintModal.tsx` or a clearly scoped print component; do not mix print layout rules into unrelated business screens.
10. Firestore Security Rules are the authorization boundary; client validation is for user feedback only. Do not imply transactional guarantees or real accounting integration unless explicitly implemented.

## Work-session workflow

At the start of a session:

1. Read this file and the relevant file(s) under `document/feature/`.
2. Inspect the current implementation, context actions, domain types, and any related feature boundaries before editing.
3. Identify which feature(s) and workflow transitions are affected.

During implementation:

1. Make the smallest cohesive change that satisfies the request.
2. Keep feature-specific state local unless it must be shared across screens.
3. Update types and context actions when the data contract or workflow changes.
4. Preserve existing Firestore data and migration behavior, or document the intentional change. Never hard-delete an unspecified tenant's data.

Before ending every session:

1. Run the relevant checks, normally `npm run lint` and `npm run build`.
2. Manually verify the changed flow when possible, including empty, error, and reset states.
3. Create or update `document/feature/{feature_name}.md` for every feature touched. Use lowercase kebab-case for `{feature_name}`, for example `document/feature/sales-orders.md`.
4. Record what changed, why, the files touched, data/workflow effects, validation performed, and follow-up work.
5. If a change affects multiple features, update each feature document and cross-link the related documents.

## Feature documentation template

Create the directory and file when needed. Replace `{feature_name}` with a stable lowercase kebab-case name.

```md
# {Feature name}

## Scope
- What this feature owns.
- What it intentionally does not own.

## Current behavior
- User-visible behavior and supported workflows.

## Architecture
- Entry component(s).
- Context collections/actions used.
- Types, migrations, and production data dependencies involved.
- Persistence or external dependencies.

## Important rules
- Invariants, status transitions, permissions, calculations, and edge cases.

## Files
- `path/to/file.tsx` — responsibility.

## Session log

### YYYY-MM-DD — short session title
- Changes:
- Decisions:
- Validation:
- Known issues / follow-up:
```

The session log is append-only. Keep prior entries; do not rewrite history to make a later implementation look like an earlier one.

## Validation commands

```bash
npm install
npm run lint       # TypeScript check (`tsc --noEmit`)
npm run build      # Production Vite build
npm run dev        # Local development server on port 3000
```

Use PowerShell equivalents when working from Windows. `npm run clean` is destructive to generated output, so use it only when a clean build is needed and the target files are understood.

## Handoff standard

A completed work session should leave the repository understandable without relying on chat history. The code, this guide, and the relevant `document/feature/*.md` files must agree about current behavior. If behavior is incomplete, environment-specific, or intentionally simulated, say so explicitly in the feature document and in the final handoff.

## Data access and caching rules

- Use the Firebase Auth and Firestore emulators for development and test data. Start them with `npm run firebase:emulators`, then run the app with `npm run dev:emulator`. Do not use the production `.env` file for test fixtures.
- Keep the inventory list query limited to folders and item balances. Do not load nested movement history as part of the inventory screen query.
- Load movement history only when a report, audit screen, or item-history view needs it. Use paginated reads with a visible `Load more` action for unbounded activity lists.
- Keep Firestore reads in repository files. Prefer collection-group queries with an explicit `workspaceId` and the matching Firestore index when cross-item activity is required.
- Persist only the documents changed by an action. Do not call a full-workspace snapshot writer for ordinary folder, item, price, stock, or movement changes. Full snapshot writes are reserved for explicit migrations.
- Record every stock addition or deduction with a Firestore transaction that reads the latest item document, validates the requested quantity, updates the balance, and creates the movement record atomically. Cached quantities are display values only and must never be used as the committed starting balance.
- Product edits must write only product metadata. Never persist a full cached item object for an edit, because that can overwrite a newer stock quantity. Movement records are append-only except for explicitly authorized soft-delete or migration fields.
- Use workspace-scoped TanStack Query keys. The inventory screen must use a live Firestore `onSnapshot` subscription for folders and items with `staleTime: 0`; TanStack Query is the in-memory state adapter, not the authority. Reports and activity history may use a ten-second in-memory cache with pagination. Do not persist application query data in browser storage. Invalidate activity queries after successful Firestore folder, item, price, stock, movement, or soft-delete writes; do not depend on inventory invalidation when the live listener is active.
- When adding a new paginated query, document its page size, cursor behavior, index requirements, and migration/backfill behavior in the relevant feature document.

## Workspace access

- Use the Spark-compatible invite-code flow for new users. The owner generates a code and the new user enters it during sign-up.
- Do not create another user's Firebase Auth account from the browser Auth client; it replaces the current session.
- Store workspace member permissions under `workspaces/{workspaceId}/members/{uid}.permissions` and enforce them in `firestore.rules`; UI hiding is not security.
- Owner-managed account creation and password changes require a separate Admin SDK backend or the Firebase Blaze plan; do not reintroduce a Cloud Functions dependency without explicit approval.
