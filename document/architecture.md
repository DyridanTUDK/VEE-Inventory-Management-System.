# Application architecture

## Feature boundaries

- `src/feature/authentication/` contains authentication screens.
- `src/feature/inventory/` contains inventory route composition and inventory-specific tables, dialogs, and audit views.
- `src/feature/shared-ui/` contains reusable branding, workspace navigation, invite UI, and other cross-feature compositions. Shared UI must not be hidden inside a feature folder.
- `src/context/InventoryContext.tsx` owns React lifecycle state, TanStack Query cache orchestration, Firebase Auth lifecycle, and the feature-facing action API. It is not a Firestore repository.
- `src/lib/firestore/` contains every Firestore SDK call, document path, read, write, batch, and migration. Repositories return typed domain data and do not render UI.
- `src/lib/inventory/` contains pure inventory contracts and business actions such as validation, stock movement, and soft deletion. These modules do not import React or Firebase.
- `src/types/index.ts` contains shared production domain contracts. New workspaces are not seeded with demo inventory records.

## Data access, emulator, and cache policy

- Development uses the Firebase Auth and Firestore emulators through `npm run firebase:emulators` and `npm run dev:emulator`. Production Firebase credentials and test fixtures must remain separate.
- The inventory screen performs an initial folders/items read, then subscribes to live folder and item snapshots with Firestore `onSnapshot`. Movement history is not part of the inventory subscription or list read.
- Movement history is loaded on demand through the paginated `transactions` collection-group query. Transactions include `workspaceId`, and `firestore.indexes.json` defines the workspace/date index required by that query.
- Existing transaction records without `workspaceId` are backfilled only when movement data is first requested. This migration is intentionally outside the normal inventory load.
- Inventory actions use targeted Firestore writes. `persistInventorySnapshot` is migration-only; ordinary actions use `persistInventoryDiff` to write only changed folders, items, and transactions.
- Stock additions and deductions are the exception to client-computed mutations: they must use `runTransaction` in the Firestore repository, read the latest item balance inside the transaction, update the item, and create the movement record atomically. Never calculate a committed stock balance from TanStack Query data.
- Product detail edits must use targeted field writes for name, product code, unit, and price. They must never write a cached quantity back to Firestore. Firestore rules reject arbitrary quantity changes unless they are linked to a movement created in the same transaction.
- Inventory folders and items use TanStack Query as an in-memory state adapter for the live Firestore subscription; they use `staleTime: 0`, are not persisted, and do not rely on a ten-second stale cache. Reports and activity history retain ten-second in-memory caching for their paginated reads. Do not persist application data or report settings in `localStorage` or `sessionStorage`. Firestore remains the source of truth, and activity queries are invalidated after successful mutations.
- Paginated activity uses a 100-record page size and an explicit Load more action. Changes to this size or query index must be documented with the affected feature.

## Required implementation pattern

When adding an inventory workflow:

1. Define or update the domain contract in `src/types/index.ts` or `src/lib/inventory/inventory-types.ts`.
2. Put validation and state-transition rules in `src/lib/inventory/*.ts` as pure functions.
3. Put Firestore reads/writes and document hierarchy logic in `src/lib/firestore/*.ts`.
4. Expose the operation through `InventoryContext.tsx` when it needs shared state or query invalidation.
5. Keep TSX files focused on rendering, local UI state, TanStack Form validation display, and calls to the context API.
6. Put feature-specific components in their feature directory; put components reused by two or more features in `src/feature/shared-ui/`. Navigation and workspace-level compositions belong in `shared-ui` or `application-shell`, never in an unrelated feature directory.
7. Split dialogs/forms, tables, navigation, and reports into separate files when a screen has more than one responsibility.

## Inventory persistence

The canonical tenant-scoped structure is:

```text
workspaces/{workspaceId}/folders/{folderId}
workspaces/{workspaceId}/folders/{folderId}/items/{itemId}
workspaces/{workspaceId}/folders/{folderId}/items/{itemId}/transactions/{transactionId}
```

Deletes are soft deletes. Existing Firestore records are not hard-deleted automatically; a workspace reset must be an explicit, scoped operation.
