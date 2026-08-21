# VEE Inventory Management System

VEE Inventory Management System is a focused, multi-tenant inventory workspace for recording products, folders, stock additions, deductions, and daily stock activity. It is designed for practical warehouse use with Firebase Authentication, Cloud Firestore, TanStack Router, TanStack Query, and TanStack Form.

## What it includes

- Email/password and Google sign-in.
- Workspace creation for new accounts.
- Workspace membership through owner-generated invite codes.
- Folder-based inventory with items nested under their folder.
- Product code, unit of measure, price, and quantity tracking.
- Atomic Add stock and Deduct stock operations.
- Soft deletion for folders and products.
- Permission-aware inventory, reports, settings, and team-access screens.
- Paginated stock movement history and weekly stock reports.
- Live inventory updates through Firestore listeners, with short-lived caching reserved for reports and history.
- Firebase Auth and Firestore emulator support for development.

## Technology

- React 19 and TypeScript
- Vite
- Tailwind CSS v4
- Firebase Authentication and Cloud Firestore
- TanStack Router, Query, and Form
- shadcn-style Radix UI components
- Lucide icons

## Requirements

- Node.js 20 or newer
- npm
- A Firebase project for hosted development and deployment

## Local setup

Install dependencies:

```bash
npm install
```

Create a local environment file from the example:

```bash
copy .env.example .env.local
```

Then fill in the Firebase Web App values from Firebase Console → Project settings → Your apps. The required variables are documented in [.env.example](.env.example).

Start the application against Firebase:

```bash
npm run dev
```

The app runs at `http://localhost:3000`.

## Emulator development

Use the Firebase emulators while developing or testing changes that write data. This keeps test users and inventory records separate from the hosted project.

In one terminal:

```bash
npm run firebase:emulators
```

In another terminal:

```bash
npm run dev:emulator
```

The emulator UI is available at `http://localhost:4000`. The local emulator configuration uses Auth on port `9099` and Firestore on port `8080`.

Never use production credentials or production inventory as test fixtures.

## Firebase configuration

The Firebase project is selected by [.firebaserc](.firebaserc). The repository currently targets the `vee-bd` project.

Firebase files:

- [firebase.json](firebase.json) — Hosting, Firestore rules, indexes, and emulator configuration.
- [firestore.rules](firestore.rules) — tenant membership and permission enforcement.
- [firestore.indexes.json](firestore.indexes.json) — indexes for paginated transaction queries.

Enable these Firebase Authentication providers before testing sign-in:

- Email/password
- Google

Deploy Firestore rules and indexes before using hosted reports or stock movement history:

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

Build and deploy Hosting:

```bash
npm run build
firebase deploy --only hosting
```

If the Firebase CLI returns an HTML/`<!DOCTYPE>` parsing error, re-authenticate and deploy each target separately:

```bash
firebase logout
firebase login --reauth
firebase use vee-bd
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
firebase deploy --only hosting
```

## Architecture

The application is organized by business feature:

```text
src/
├── App.tsx                    # providers and application composition
├── router.tsx                 # TanStack Router routes and guards
├── context/                   # auth, workspace, query, and feature actions
├── feature/
│   ├── authentication/        # sign-in and sign-up
│   ├── inventory/             # inventory workspace, tables, dialogs, audit
│   ├── reports/               # weekly stock report
│   ├── settings/              # workspace settings
│   ├── team-access/           # members, permissions, invite codes
│   └── shared-ui/             # navigation, branding, shared workspace UI
├── lib/
│   ├── firebase.ts            # Firebase initialization and emulator wiring
│   ├── firestore/             # all Firestore reads, writes, and paths
│   └── inventory/              # pure validation and inventory rules
└── types/                     # shared domain contracts
```

UI components stay in `.tsx` files. Firestore access stays in TypeScript repositories under `src/lib/firestore/`. Feature components call context actions and do not directly contain Firestore SDK operations.

The tenant-scoped Firestore structure is:

```text
workspaces/{workspaceId}
└── folders/{folderId}
    └── items/{itemId}
        └── transactions/{transactionId}
```

Every active read and write is scoped to the current workspace membership. Deletes are soft deletes using `deletedAt` and `deletedBy`; business records are not hard-deleted by the application.

## Data and concurrency rules

- The inventory list loads folders and items only; it does not load transaction history.
- Reports and Stock movements load transactions lazily and page the results.
- The inventory page subscribes to live folders and items with Firestore listeners; TanStack Query is used as the in-memory UI state adapter and inventory data is not persisted in localStorage or sessionStorage.
- Reports and stock movement history use ten-second in-memory caching and paginated reads. Successful writes invalidate activity queries, while inventory listeners receive folder/item changes directly.
- Product edits use targeted field updates and never overwrite the current quantity with a cached value.
- Add and Deduct use a Firestore transaction that reads the latest server balance, updates the item, and creates the movement atomically.
- Firestore rules validate workspace membership, permissions, movement arithmetic, and soft-delete behavior.

For the full working agreement, see [agents.md](agents.md) and [document/architecture.md](document/architecture.md).

## Development commands

```bash
npm run dev              # Vite development server
npm run dev:emulator    # Vite with emulator environment
npm run firebase:emulators
npm run lint             # TypeScript validation
npm run build            # Production build
npm run preview          # Preview the production build
```

## Documentation

- [Architecture](document/architecture.md)
- [Inventory feature](document/feature/inventory.md)
- [Reports feature](document/feature/reports.md)
- [Settings feature](document/feature/settings.md)
- [Team and access feature](document/feature/team-access.md)
- [Feature organization](document/feature/feature-organization.md)
- [Application shell](document/feature/application-shell.md)

## Security notes

Firebase Web configuration values are safe to expose in a browser application, but they are not authorization. Access control is enforced by Firebase Authentication and [firestore.rules](firestore.rules). Never commit `.env.local`, service-account files, private keys, or Admin SDK credentials. The repository `.gitignore` excludes these files.

## Current limitations

- Invite-code onboarding is the Spark-compatible member onboarding path.
- Owner-managed account creation with a server-side password requires a trusted Admin SDK backend and is not enabled in the client-only deployment.
- Reports currently support on-screen weekly viewing; export remains a future capability.
- Firebase CLI deployment requires the correct Firebase project access and a current CLI login.
