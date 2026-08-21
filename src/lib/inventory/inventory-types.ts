import { InventoryItem, InventoryTab, InventoryTransaction } from '../../types';

export interface InventorySnapshot {
  tabs: InventoryTab[];
  items: InventoryItem[];
  transactions: InventoryTransaction[];
}

export const EMPTY_INVENTORY_SNAPSHOT: InventorySnapshot = {
  tabs: [],
  items: [],
  transactions: [],
};

export const isActiveInventoryRecord = (record: { deletedAt?: string | null }) => !record.deletedAt;
