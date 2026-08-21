import { collection, collectionGroup, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, setDoc, startAfter, where, writeBatch, type DocumentData, type DocumentReference, type QueryDocumentSnapshot, type Unsubscribe } from 'firebase/firestore';
import { firebaseDb } from '../firebase';
import { AuthenticatedUser, InventoryItem, InventoryTab, InventoryTransaction, InventoryTransactionType } from '../../types';
import { EMPTY_INVENTORY_SNAPSHOT, InventorySnapshot } from '../inventory/inventory-types';
import { inventoryTimestamp, makeInventoryId } from '../inventory/inventory-actions';
import { quantityDecimalPlaces } from '../inventory/inventory-units';

const legacyInventoryDocument = (workspaceId: string) => doc(firebaseDb, 'workspaces', workspaceId, 'inventory', 'state');
const foldersCollection = (workspaceId: string) => collection(firebaseDb, 'workspaces', workspaceId, 'folders');
const folderDocument = (workspaceId: string, folderId: string) => doc(firebaseDb, 'workspaces', workspaceId, 'folders', folderId);
const itemsCollection = (workspaceId: string, folderId: string) => collection(firebaseDb, 'workspaces', workspaceId, 'folders', folderId, 'items');
const itemDocument = (workspaceId: string, folderId: string, itemId: string) => doc(firebaseDb, 'workspaces', workspaceId, 'folders', folderId, 'items', itemId);
const transactionsCollection = (workspaceId: string, folderId: string, itemId: string) => collection(firebaseDb, 'workspaces', workspaceId, 'folders', folderId, 'items', itemId, 'transactions');
const transactionDocument = (workspaceId: string, folderId: string, itemId: string, transactionId: string) => doc(firebaseDb, 'workspaces', workspaceId, 'folders', folderId, 'items', itemId, 'transactions', transactionId);

const legacyMockItemIds = new Set(['item-copper', 'item-pvc', 'item-brass', 'item-mcb', 'item-switch', 'item-led', 'item-db', 'item-carton', 'item-label']);
const legacyMockTransactionIds = new Set(['txn-copper', 'txn-pvc', 'txn-brass', 'txn-mcb', 'txn-switch', 'txn-led', 'txn-led-out', 'txn-db', 'txn-carton', 'txn-label']);

const normalizeSnapshot = (data: Partial<InventorySnapshot>): InventorySnapshot => ({
  tabs: Array.isArray(data.tabs) ? data.tabs.map((tab) => ({ ...tab, deletedAt: tab.deletedAt ?? null })) as InventoryTab[] : [],
  items: Array.isArray(data.items) ? data.items.map((item) => ({ ...item, deletedAt: item.deletedAt ?? null })) as InventoryItem[] : [],
  transactions: Array.isArray(data.transactions) ? data.transactions.map((transaction) => ({ ...transaction, deletedAt: transaction.deletedAt ?? null })) as InventoryTransaction[] : [],
});

const removeLegacyMockRecords = (snapshot: InventorySnapshot): InventorySnapshot => {
  const deletedAt = inventoryTimestamp();
  return {
    ...snapshot,
    items: snapshot.items.map((item) => legacyMockItemIds.has(item.id) && !item.deletedAt ? { ...item, deletedAt } : item),
    transactions: snapshot.transactions.map((transaction) => legacyMockTransactionIds.has(transaction.id) && !transaction.deletedAt ? { ...transaction, deletedAt } : transaction),
  };
};

type FirestoreWrite = { ref: DocumentReference; data: object; merge?: boolean };

const commitWrites = async (writes: FirestoreWrite[]) => {
  for (let index = 0; index < writes.length; index += 450) {
    const batch = writeBatch(firebaseDb);
    writes.slice(index, index + 450).forEach(({ ref, data, merge }) => { if (merge) batch.set(ref, data, { merge: true }); else batch.set(ref, data); });
    await batch.commit();
  }
};

export const persistInventorySnapshot = async (workspaceId: string, snapshot: InventorySnapshot) => {
  const writes: FirestoreWrite[] = [];
  snapshot.tabs.forEach((folder) => writes.push({ ref: folderDocument(workspaceId, folder.id), data: folder }));
  snapshot.items.forEach((item) => writes.push({ ref: itemDocument(workspaceId, item.tabId, item.id), data: item }));
  snapshot.transactions.forEach((transaction) => writes.push({ ref: transactionDocument(workspaceId, transaction.tabId, transaction.itemId, transaction.id), data: { ...transactionData(workspaceId, transaction), createdAt: serverTimestamp() } }));
  await commitWrites(writes);
};

const readFolder = (id: string, data: Record<string, unknown>): InventoryTab => ({ id, name: String(data.name || 'Untitled folder'), type: data.type === 'category' || data.type === 'location' ? data.type : 'custom', createdAt: String(data.createdAt || inventoryTimestamp()), deletedAt: data.deletedAt ? String(data.deletedAt) : null });
const readItem = (folderId: string, id: string, data: Record<string, unknown>): InventoryItem => ({ id, tabId: folderId, name: String(data.name || 'Untitled item'), productCode: String(data.productCode || ''), unit: String(data.unit || 'unit'), pricePerUnit: Number(data.pricePerUnit || 0), quantity: Number(data.quantity || 0), createdAt: String(data.createdAt || inventoryTimestamp()), deletedAt: data.deletedAt ? String(data.deletedAt) : null });
const readDate = (value: unknown) => value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function' ? value.toDate().toISOString().slice(0, 16).replace('T', ' ') : String(value || inventoryTimestamp());
const readTransaction = (folderId: string, itemId: string, id: string, data: Record<string, unknown>): InventoryTransaction => ({ id, tabId: folderId, itemId, type: data.type === 'deduct' ? 'deduct' : 'add', quantity: Number(data.quantity || 0), balanceBefore: data.balanceBefore == null ? undefined : Number(data.balanceBefore), balanceAfter: Number(data.balanceAfter || 0), note: String(data.note || ''), createdBy: String(data.createdBy || 'VEE user'), createdAt: readDate(data.createdAt), deletedAt: data.deletedAt ? String(data.deletedAt) : null });

const transactionData = (workspaceId: string, transaction: InventoryTransaction) => ({ ...transaction, workspaceId });

export type TransactionPage = { transactions: InventoryTransaction[]; hasMore: boolean; cursor?: QueryDocumentSnapshot<DocumentData> };
export type StockMovementTransactionResult = { item: InventoryItem; movement: InventoryTransaction };

export const commitStockMovement = async (workspaceId: string, folderId: string, itemId: string, type: InventoryTransactionType, requestedQuantity: number, note: string | undefined, actor: AuthenticatedUser): Promise<StockMovementTransactionResult> => {
  const folderRef = folderDocument(workspaceId, folderId);
  const itemRef = itemDocument(workspaceId, folderId, itemId);
  const movementId = makeInventoryId('transaction');
  const movementRef = transactionDocument(workspaceId, folderId, itemId, movementId);

  return runTransaction(firebaseDb, async (firestoreTransaction) => {
    const [folderSnapshot, itemSnapshot] = await Promise.all([
      firestoreTransaction.get(folderRef),
      firestoreTransaction.get(itemRef),
    ]);
    if (!folderSnapshot.exists() || folderSnapshot.data().deletedAt) throw new Error('inventory/folder-not-found');
    if (!itemSnapshot.exists() || itemSnapshot.data().deletedAt) throw new Error('inventory/item-not-found');

    const item = readItem(folderId, itemSnapshot.id, itemSnapshot.data());
    const amount = Number(Number(requestedQuantity).toFixed(quantityDecimalPlaces(item.unit)));
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('inventory/invalid-quantity');

    const balanceBefore = item.quantity;
    const balanceAfter = Number((type === 'add' ? balanceBefore + amount : balanceBefore - amount).toFixed(quantityDecimalPlaces(item.unit)));
    if (balanceAfter < 0) throw new Error(`inventory/insufficient-stock:${balanceBefore}`);

    const createdAt = inventoryTimestamp();
    const movement: InventoryTransaction = {
      id: movementId,
      workspaceId,
      tabId: folderId,
      itemId,
      type,
      quantity: amount,
      balanceBefore,
      balanceAfter,
      note: note?.trim() || (type === 'add' ? 'Stock added' : 'Stock deducted'),
      createdBy: actor.name,
      createdAt,
      deletedAt: null,
    };

    firestoreTransaction.update(itemRef, { quantity: balanceAfter, lastMovementId: movementId, updatedAt: createdAt, updatedBy: actor.id });
    firestoreTransaction.set(movementRef, { ...transactionData(workspaceId, movement), createdAt: serverTimestamp() });

    return { item: { ...item, quantity: balanceAfter }, movement };
  });
};

/** Compatibility path for older workspaces before the collection-group index is deployed. */
export const loadNestedTransactionsPage = async (workspaceId: string, items: InventoryItem[]): Promise<TransactionPage> => {
  const itemTransactions = await Promise.all(items.map(async (item) => getDocs(transactionsCollection(workspaceId, item.tabId, item.id))));
  const transactions = itemTransactions.flatMap((snapshots) => snapshots.docs.map((snapshot) => {
    const data = snapshot.data();
    return readTransaction(String(data.tabId || ''), String(data.itemId || ''), snapshot.id, data);
  })).filter((transaction) => !transaction.deletedAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { transactions, hasMore: false };
};

export const loadTransactionsPage = async (workspaceId: string, pageSize = 100, cursor?: QueryDocumentSnapshot<DocumentData>): Promise<TransactionPage> => {
  const constraints = [where('workspaceId', '==', workspaceId), orderBy('createdAt', 'desc'), limit(pageSize)] as const;
  const transactionQuery = cursor ? query(collectionGroup(firebaseDb, 'transactions'), ...constraints.slice(0, 2), startAfter(cursor), constraints[2]) : query(collectionGroup(firebaseDb, 'transactions'), ...constraints);
  const snapshots = await getDocs(transactionQuery);
  return { transactions: snapshots.docs.map((snapshot) => readTransaction(String(snapshot.data().tabId || ''), String(snapshot.data().itemId || ''), snapshot.id, snapshot.data())).filter((transaction) => !transaction.deletedAt), hasMore: snapshots.docs.length === pageSize, cursor: snapshots.docs.at(-1) };
};

export const backfillTransactionWorkspaceIds = async (workspaceId: string, items: InventoryItem[]) => {
  const writes: FirestoreWrite[] = [];
  const itemTransactions = await Promise.all(items.map(async (item) => getDocs(transactionsCollection(workspaceId, item.tabId, item.id))));
  itemTransactions.flatMap((snapshots) => snapshots.docs).forEach((snapshot) => {
    if (!snapshot.data().workspaceId) writes.push({ ref: snapshot.ref, data: { workspaceId }, merge: true });
  });
  await commitWrites(writes);
};

export const loadInventorySnapshot = async (workspaceId: string): Promise<InventorySnapshot> => {
  const folderSnapshots = await getDocs(foldersCollection(workspaceId));
  if (folderSnapshots.empty) {
    const legacySnapshot = await getDoc(legacyInventoryDocument(workspaceId));
    const legacyData = legacySnapshot.exists() ? legacySnapshot.data() : null;
    if (legacyData && !legacyData.deletedAt && !legacyData.migratedTo) {
      const migratedSnapshot = removeLegacyMockRecords(normalizeSnapshot(legacyData));
      await persistInventorySnapshot(workspaceId, migratedSnapshot);
      await setDoc(legacyInventoryDocument(workspaceId), { deletedAt: inventoryTimestamp(), migratedTo: 'folders', migratedAt: serverTimestamp() }, { merge: true });
      return migratedSnapshot;
    }
    return EMPTY_INVENTORY_SNAPSHOT;
  }

  const folderRecords = folderSnapshots.docs.map((folderSnapshot) => readFolder(folderSnapshot.id, folderSnapshot.data()));
  const itemGroups = await Promise.all(folderSnapshots.docs.map(async (folderSnapshot) => {
    const itemSnapshots = await getDocs(itemsCollection(workspaceId, folderSnapshot.id));
    return itemSnapshots.docs.map((itemSnapshot) => {
      const item = readItem(folderSnapshot.id, itemSnapshot.id, itemSnapshot.data());
      return { item };
    });
  }));
  const loadedSnapshot: InventorySnapshot = { tabs: folderRecords, items: itemGroups.flatMap((group) => group.map(({ item }) => item)), transactions: [] };
  return loadedSnapshot;
};

/**
 * Keeps the folders and their direct items in sync without subscribing to
 * movement history. Transaction history remains an explicit, paginated read.
 */
export const subscribeToInventory = (workspaceId: string, onChange: (snapshot: InventorySnapshot) => void, onError: (error: unknown) => void): Unsubscribe => {
  const folders = new Map<string, InventoryTab>();
  const items = new Map<string, InventoryItem>();
  const itemUnsubscribes = new Map<string, Unsubscribe>();
  let stopped = false;

  const emit = () => {
    if (stopped) return;
    onChange({ tabs: [...folders.values()], items: [...items.values()], transactions: [] });
  };

  const subscribeToFolderItems = (folderId: string) => {
    if (itemUnsubscribes.has(folderId)) return;
    const unsubscribe = onSnapshot(itemsCollection(workspaceId, folderId), (snapshot) => {
      const folderItemIds = new Set<string>();
      snapshot.docs.forEach((itemSnapshot) => {
        const item = readItem(folderId, itemSnapshot.id, itemSnapshot.data());
        items.set(item.id, item);
        folderItemIds.add(item.id);
      });
      [...items.values()].forEach((item) => {
        if (item.tabId === folderId && !folderItemIds.has(item.id)) items.delete(item.id);
      });
      emit();
    }, onError);
    itemUnsubscribes.set(folderId, unsubscribe);
  };

  const unsubscribeFolders = onSnapshot(foldersCollection(workspaceId), (snapshot) => {
    const folderIds = new Set<string>();
    snapshot.docs.forEach((folderSnapshot) => {
      const folder = readFolder(folderSnapshot.id, folderSnapshot.data());
      folders.set(folder.id, folder);
      folderIds.add(folder.id);
      subscribeToFolderItems(folder.id);
    });
    [...folders.keys()].forEach((folderId) => {
      if (folderIds.has(folderId)) return;
      folders.delete(folderId);
      itemUnsubscribes.get(folderId)?.();
      itemUnsubscribes.delete(folderId);
      [...items.values()].forEach((item) => { if (item.tabId === folderId) items.delete(item.id); });
    });
    emit();
  }, onError);

  return () => {
    stopped = true;
    unsubscribeFolders();
    itemUnsubscribes.forEach((unsubscribe) => unsubscribe());
    itemUnsubscribes.clear();
  };
};

export const persistInventoryDiff = async (workspaceId: string, previous: InventorySnapshot, next: InventorySnapshot) => {
  const writes: FirestoreWrite[] = [];
  const previousFolders = new Map(previous.tabs.map((folder) => [folder.id, folder]));
  const previousItems = new Map(previous.items.map((item) => [item.id, item]));
  const previousTransactions = new Map(previous.transactions.map((transaction) => [transaction.id, transaction]));
  next.tabs.forEach((folder) => { if (JSON.stringify(previousFolders.get(folder.id)) !== JSON.stringify(folder)) writes.push({ ref: folderDocument(workspaceId, folder.id), data: folder }); });
  next.items.forEach((item) => {
    const previousItem = previousItems.get(item.id);
    if (JSON.stringify(previousItem) === JSON.stringify(item)) return;
    if (!previousItem) {
      writes.push({ ref: itemDocument(workspaceId, item.tabId, item.id), data: item });
      return;
    }
    const data: Record<string, unknown> = {};
    (['name', 'productCode', 'unit', 'pricePerUnit', 'deletedAt', 'deletedBy'] as const).forEach((field) => {
      if (JSON.stringify(previousItem[field]) !== JSON.stringify(item[field])) data[field] = item[field];
    });
    if (Object.keys(data).length) writes.push({ ref: itemDocument(workspaceId, item.tabId, item.id), data, merge: true });
  });
  next.transactions.forEach((transaction) => {
    const previousTransaction = previousTransactions.get(transaction.id);
    if (JSON.stringify(previousTransaction) === JSON.stringify(transaction)) return;
    const ref = transactionDocument(workspaceId, transaction.tabId, transaction.itemId, transaction.id);
    if (!previousTransaction) {
      writes.push({ ref, data: { ...transactionData(workspaceId, transaction), createdAt: serverTimestamp() } });
      return;
    }
    const data: Record<string, unknown> = {};
    (['deletedAt', 'deletedBy', 'workspaceId'] as const).forEach((field) => {
      if (JSON.stringify(previousTransaction[field]) !== JSON.stringify(transaction[field])) data[field] = transaction[field];
    });
    if (Object.keys(data).length) writes.push({ ref, data, merge: true });
  });
  await commitWrites(writes);
};
