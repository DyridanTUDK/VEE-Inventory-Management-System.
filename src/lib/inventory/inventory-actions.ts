import {
  ActionResult,
  CreateItemResult,
  AuthenticatedUser,
  InventoryItem,
  InventoryItemInput,
  InventoryItemUpdateInput,
  InventoryTab,
  InventoryTabType,
  InventoryTransaction,
  InventoryTransactionType,
  TabResult,
} from '../../types';
import { InventorySnapshot } from './inventory-types';
import { quantityDecimalPlaces } from './inventory-units';

export const makeInventoryId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export const inventoryTimestamp = () => {
  const date = new Date();
  return `${date.toISOString().slice(0, 10)} ${date.toTimeString().slice(0, 5)}`;
};

export const createFolder = (snapshot: InventorySnapshot, name: string, type: InventoryTabType): { snapshot: InventorySnapshot; result: TabResult } => {
  const cleanName = name.trim();
  if (!cleanName) return { snapshot, result: { success: false, error: 'Give this folder a name.' } };
  if (snapshot.tabs.some((tab) => !tab.deletedAt && tab.name.toLowerCase() === cleanName.toLowerCase())) {
    return { snapshot, result: { success: false, error: 'A folder with that name already exists.' } };
  }
  const tab: InventoryTab = { id: makeInventoryId('folder'), name: cleanName, type, createdAt: inventoryTimestamp(), deletedAt: null };
  return { snapshot: { ...snapshot, tabs: [...snapshot.tabs, tab] }, result: { success: true, tab } };
};

export const renameFolder = (snapshot: InventorySnapshot, id: string, name: string): { snapshot: InventorySnapshot; result: ActionResult } => {
  const cleanName = name.trim();
  if (!cleanName) return { snapshot, result: { success: false, error: 'Give this folder a name.' } };
  if (snapshot.tabs.some((tab) => tab.id !== id && !tab.deletedAt && tab.name.toLowerCase() === cleanName.toLowerCase())) {
    return { snapshot, result: { success: false, error: 'A folder with that name already exists.' } };
  }
  return { snapshot: { ...snapshot, tabs: snapshot.tabs.map((tab) => tab.id === id ? { ...tab, name: cleanName } : tab) }, result: { success: true } };
};

export const softDeleteFolder = (snapshot: InventorySnapshot, id: string, deletedBy: string): { snapshot: InventorySnapshot; result: ActionResult } => {
  const folder = snapshot.tabs.find((tab) => tab.id === id && !tab.deletedAt);
  if (!folder) return { snapshot, result: { success: false, error: 'That folder could not be found.' } };
  const deletedAt = inventoryTimestamp();
  return {
    snapshot: {
      ...snapshot,
      tabs: snapshot.tabs.map((tab) => tab.id === id ? { ...tab, deletedAt, deletedBy } : tab),
      items: snapshot.items.map((item) => item.tabId === id ? { ...item, deletedAt, deletedBy } : item),
      transactions: snapshot.transactions.map((transaction) => transaction.tabId === id ? { ...transaction, deletedAt, deletedBy } : transaction),
    },
    result: { success: true },
  };
};

export const createInventoryItem = (snapshot: InventorySnapshot, tabId: string, input: InventoryItemInput, actor: AuthenticatedUser): { snapshot: InventorySnapshot; result: CreateItemResult } => {
  const cleanName = input.name.trim();
  const cleanProductCode = input.productCode.trim().toUpperCase();
  const cleanUnit = input.unit.trim();
  const pricePerUnit = Number(input.pricePerUnit);
  const initialQuantity = Number(Number(input.quantity).toFixed(quantityDecimalPlaces(input.unit)));
  if (!cleanName || !cleanProductCode || !cleanUnit) return { snapshot, result: { success: false, error: 'Add an item name, product code, and unit.' } };
  if (!Number.isFinite(pricePerUnit) || pricePerUnit < 0) return { snapshot, result: { success: false, error: 'Price per unit must be zero or greater.' } };
  if (!Number.isFinite(initialQuantity) || initialQuantity < 0) return { snapshot, result: { success: false, error: 'Opening quantity must be zero or greater.' } };
  if (!snapshot.tabs.some((tab) => tab.id === tabId && !tab.deletedAt)) return { snapshot, result: { success: false, error: 'Select a valid folder.' } };
  if (snapshot.items.some((item) => item.tabId === tabId && !item.deletedAt && item.name.toLowerCase() === cleanName.toLowerCase())) return { snapshot, result: { success: false, error: 'That item already exists in this folder.' } };
  if (snapshot.items.some((item) => !item.deletedAt && item.productCode.toLowerCase() === cleanProductCode.toLowerCase())) return { snapshot, result: { success: false, error: 'That product code is already in use.' } };
  const createdAt = inventoryTimestamp();
  const item: InventoryItem = { id: makeInventoryId('item'), tabId, name: cleanName, productCode: cleanProductCode, unit: cleanUnit, pricePerUnit, quantity: initialQuantity, createdAt, deletedAt: null };
  const openingTransaction: InventoryTransaction | null = initialQuantity > 0 ? {
    id: makeInventoryId('transaction'), tabId, itemId: item.id, type: 'add', quantity: initialQuantity, balanceBefore: 0, balanceAfter: initialQuantity, note: 'Opening balance', createdBy: actor.name, createdAt, deletedAt: null,
  } : null;
  return {
    snapshot: { ...snapshot, items: [...snapshot.items, item], transactions: openingTransaction ? [openingTransaction, ...snapshot.transactions] : snapshot.transactions },
    result: { success: true, item },
  };
};

export const softDeleteInventoryItem = (snapshot: InventorySnapshot, id: string, deletedBy: string): { snapshot: InventorySnapshot; result: ActionResult } => {
  const item = snapshot.items.find((candidate) => candidate.id === id && !candidate.deletedAt);
  if (!item) return { snapshot, result: { success: false, error: 'That inventory item could not be found.' } };
  if (item.quantity > 0) return { snapshot, result: { success: false, error: 'Deduct the remaining stock before deleting this item.' } };
  const deletedAt = inventoryTimestamp();
  return {
    snapshot: { ...snapshot, items: snapshot.items.map((candidate) => candidate.id === id ? { ...candidate, deletedAt, deletedBy } : candidate), transactions: snapshot.transactions.map((transaction) => transaction.itemId === id ? { ...transaction, deletedAt, deletedBy } : transaction) },
    result: { success: true },
  };
};

export const updateInventoryItem = (snapshot: InventorySnapshot, id: string, input: InventoryItemUpdateInput): { snapshot: InventorySnapshot; result: ActionResult } => {
  const item = snapshot.items.find((candidate) => candidate.id === id && !candidate.deletedAt);
  const cleanName = input.name.trim();
  const cleanProductCode = input.productCode.trim().toUpperCase();
  const cleanUnit = input.unit.trim();
  const pricePerUnit = Number(input.pricePerUnit);
  if (!item) return { snapshot, result: { success: false, error: 'That inventory item could not be found.' } };
  if (!cleanName || !cleanProductCode || !cleanUnit) return { snapshot, result: { success: false, error: 'Add an item name, product code, and unit.' } };
  if (!Number.isFinite(pricePerUnit) || pricePerUnit < 0) return { snapshot, result: { success: false, error: 'Price per unit must be zero or greater.' } };
  if (snapshot.items.some((candidate) => candidate.id !== id && !candidate.deletedAt && candidate.productCode.toLowerCase() === cleanProductCode.toLowerCase())) return { snapshot, result: { success: false, error: 'That product code is already in use.' } };
  return {
    snapshot: { ...snapshot, items: snapshot.items.map((candidate) => candidate.id === id ? { ...candidate, name: cleanName, productCode: cleanProductCode, unit: cleanUnit, pricePerUnit } : candidate) },
    result: { success: true },
  };
};

export const moveStock = (snapshot: InventorySnapshot, itemId: string, type: InventoryTransactionType, quantity: number, note: string | undefined, actor: AuthenticatedUser): { snapshot: InventorySnapshot; result: ActionResult } => {
  const item = snapshot.items.find((candidate) => candidate.id === itemId && !candidate.deletedAt);
  if (!item) return { snapshot, result: { success: false, error: 'That inventory item could not be found.' } };
  const decimalPlaces = quantityDecimalPlaces(item.unit);
  const amount = Number(Number(quantity).toFixed(decimalPlaces));
  if (!Number.isFinite(amount) || amount <= 0) return { snapshot, result: { success: false, error: 'Enter a quantity greater than zero.' } };
  if (type === 'deduct' && amount > item.quantity) return { snapshot, result: { success: false, error: `Only ${item.quantity} ${item.unit} available. Deduction was not saved.` } };
  const nextBalance = Number((type === 'add' ? item.quantity + amount : item.quantity - amount).toFixed(decimalPlaces));
  const transaction: InventoryTransaction = { id: makeInventoryId('transaction'), tabId: item.tabId, itemId, type, quantity: amount, balanceAfter: nextBalance, note: note?.trim() || (type === 'add' ? 'Stock added' : 'Stock deducted'), createdBy: actor.name, createdAt: inventoryTimestamp(), deletedAt: null };
  return { snapshot: { ...snapshot, items: snapshot.items.map((candidate) => candidate.id === itemId ? { ...candidate, quantity: nextBalance } : candidate), transactions: [transaction, ...snapshot.transactions] }, result: { success: true } };
};
