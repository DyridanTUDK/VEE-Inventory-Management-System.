export type InventoryTabType = 'category' | 'location' | 'custom';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  initials: string;
}

export type WorkspaceMemberRole = 'owner' | 'member';
export type WorkspacePermissionKey = 'inventory' | 'movements' | 'reports' | 'settings' | 'teamAccess';
export type WorkspacePermission = { read: boolean; write: boolean; delete: boolean };
export type WorkspacePermissions = Record<WorkspacePermissionKey, WorkspacePermission>;
export const DEFAULT_WORKSPACE_PERMISSIONS: WorkspacePermissions = {
  inventory: { read: true, write: true, delete: false },
  movements: { read: true, write: false, delete: false },
  reports: { read: true, write: false, delete: false },
  settings: { read: false, write: false, delete: false },
  teamAccess: { read: false, write: false, delete: false },
};

export interface Workspace {
  id: string;
  name: string;
  ownerId: string;
  createdAt: string;
  deletedAt: string | null;
  deletedBy?: string;
}

export interface WorkspaceMember {
  uid: string;
  workspaceId: string;
  name: string;
  email: string;
  role: WorkspaceMemberRole;
  joinedAt: string;
  deletedAt: string | null;
  deletedBy?: string;
  permissions?: WorkspacePermissions;
}

export interface InventoryTab {
  id: string;
  name: string;
  type: InventoryTabType;
  createdAt: string;
  deletedAt: string | null;
  deletedBy?: string;
}

export interface InventoryItem {
  id: string;
  tabId: string;
  name: string;
  productCode: string;
  unit: string;
  pricePerUnit: number;
  quantity: number;
  createdAt: string;
  deletedAt: string | null;
  deletedBy?: string;
}

export type InventoryTransactionType = 'add' | 'deduct';

export interface InventoryTransaction {
  id: string;
  tabId: string;
  itemId: string;
  type: InventoryTransactionType;
  quantity: number;
  balanceBefore?: number;
  balanceAfter: number;
  note: string;
  createdBy: string;
  createdAt: string;
  deletedAt: string | null;
  deletedBy?: string;
  workspaceId?: string;
}

export interface ActionResult {
  success: boolean;
  error?: string;
}

export interface InviteResult extends ActionResult {
  code?: string;
}

export interface CreateItemResult extends ActionResult {
  item?: InventoryItem;
}

export interface TabResult extends ActionResult {
  tab?: InventoryTab;
}

export interface InventoryItemInput {
  name: string;
  productCode: string;
  unit: string;
  pricePerUnit: number;
  quantity: number;
}

export interface InventoryItemUpdateInput {
  name: string;
  productCode: string;
  unit: string;
  pricePerUnit: number;
}
