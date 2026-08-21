import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createUserWithEmailAndPassword, GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut, type User } from 'firebase/auth';
import { firebaseAuth } from '../lib/firebase';
import { createWorkspaceInvite, loadUserWorkspace, WorkspaceSetup } from '../lib/firestore/workspace-repository';
import { backfillTransactionWorkspaceIds, commitStockMovement, loadInventorySnapshot, loadNestedTransactionsPage, loadTransactionsPage as loadTransactionsPageFromFirestore, persistInventoryDiff, subscribeToInventory, type TransactionPage } from '../lib/firestore/inventory-repository';
import { createFolder, createInventoryItem, renameFolder, softDeleteFolder, softDeleteInventoryItem, updateInventoryItem } from '../lib/inventory/inventory-actions';
import { EMPTY_INVENTORY_SNAPSHOT, InventorySnapshot, isActiveInventoryRecord } from '../lib/inventory/inventory-types';
import { ActionResult, AuthenticatedUser, CreateItemResult, InventoryItem, InventoryItemInput, InventoryItemUpdateInput, InventoryTab, InventoryTabType, InventoryTransaction, InviteResult, TabResult, Workspace, WorkspaceMember } from '../types';

export interface InventoryContextValue {
  currentUser: AuthenticatedUser | null;
  authReady: boolean;
  workspace: Workspace | null;
  workspaceMember: WorkspaceMember | null;
  workspaceReady: boolean;
  inventoryReady: boolean;
  workspaceError: string;
  tabs: InventoryTab[];
  items: InventoryItem[];
  transactions: InventoryTransaction[];
  transactionsLoading: boolean;
  transactionsHasMore: boolean;
  loadTransactionsPage: (reset?: boolean) => Promise<void>;
  login: (email: string, password: string) => Promise<ActionResult>;
  signUp: (email: string, password: string, workspaceName: string, inviteCode?: string) => Promise<ActionResult>;
  loginWithGoogle: (workspaceName?: string, inviteCode?: string) => Promise<ActionResult>;
  createWorkspaceInvite: () => Promise<InviteResult>;
  logout: () => Promise<void>;
  createTab: (name: string, type: InventoryTabType) => TabResult;
  renameTab: (id: string, name: string) => ActionResult;
  deleteTab: (id: string) => ActionResult;
  deleteInventoryItem: (id: string) => ActionResult;
  updateInventoryItem: (id: string, input: InventoryItemUpdateInput) => ActionResult;
  createInventoryItem: (tabId: string, input: InventoryItemInput) => CreateItemResult;
  addStock: (itemId: string, quantity: number, note?: string) => Promise<ActionResult>;
  deductStock: (itemId: string, quantity: number, note?: string) => Promise<ActionResult>;
  getItemTransactions: (itemId: string) => InventoryTransaction[];
}

const InventoryContext = createContext<InventoryContextValue | undefined>(undefined);
const getUserName = (user: User) => user.displayName?.trim() || user.email?.split('@')[0] || 'VEE user';
const mapFirebaseUser = (user: User): AuthenticatedUser => { const name = getUserName(user); const words = name.split(/\s+/).filter(Boolean); return { id: user.uid, name, email: user.email || '', initials: words.length > 1 ? `${words[0][0]}${words[1][0]}`.toUpperCase() : name.slice(0, 2).toUpperCase() || 'VE' }; };

const getAuthErrorMessage = (error: unknown, action: 'sign in' | 'sign up' | 'continue with Google' = 'sign in') => {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  switch (code) {
    case 'auth/invalid-credential': case 'auth/user-not-found': case 'auth/wrong-password': return 'The email or password is incorrect.';
    case 'auth/too-many-requests': return 'Too many sign-in attempts. Try again later.';
    case 'auth/user-disabled': return 'This account has been disabled. Contact your administrator.';
    case 'auth/network-request-failed': return 'Network error. Check your connection and try again.';
    case 'auth/email-already-in-use': return 'An account already exists for this email. Sign in instead.';
    case 'auth/weak-password': return 'Choose a stronger password with at least 6 characters.';
    case 'auth/invalid-email': return 'Enter a valid email address.';
    case 'auth/popup-closed-by-user': case 'auth/cancelled-popup-request': return 'Google sign-in was cancelled.';
    case 'auth/popup-blocked': return 'Your browser blocked the Google sign-in popup. Allow popups and try again.';
    case 'auth/account-exists-with-different-credential': return 'An account already exists with a different sign-in method. Use that method to sign in.';
    case 'auth/operation-not-allowed': return 'This sign-in method is not enabled in Firebase.';
    default: return `Unable to ${action} right now. Try again.`;
  }
};

const getWorkspaceErrorMessage = (error: unknown) => {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  if (code === 'permission-denied') return 'You do not have permission to access this workspace.';
  if (code === 'failed-precondition') return 'Activity data needs its Firestore index. Deploy the latest Firestore rules and indexes, then try again.';
  if (code === 'unavailable') return 'Workspace data is temporarily unavailable. Check your connection and try again.';
  return 'Unable to load the workspace. Check your Firestore setup and try again.';
};

export const InventoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [workspaceMember, setWorkspaceMember] = useState<WorkspaceMember | null>(null);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');
  const pendingWorkspaceSetup = useRef<WorkspaceSetup | null>(null);
  const inventoryQueryKey = workspace ? ['inventory', workspace.id, 'snapshot'] as const : ['inventory', 'pending', 'snapshot'] as const;
  const inventoryQuery = useQuery<InventorySnapshot>({ queryKey: inventoryQueryKey, queryFn: () => workspace ? loadInventorySnapshot(workspace.id) : Promise.resolve(EMPTY_INVENTORY_SNAPSHOT), enabled: Boolean(workspace), staleTime: 0, gcTime: 10_000, refetchOnMount: false, refetchOnWindowFocus: false, refetchOnReconnect: false });
  const transactionsQueryKey = workspace ? ['inventory', workspace.id, 'transactions'] as const : ['inventory', 'pending', 'transactions'] as const;
  const transactionsQuery = useQuery<InventoryTransaction[]>({ queryKey: transactionsQueryKey, queryFn: () => Promise.resolve([]), enabled: false, staleTime: 10_000, gcTime: 10_000 });
  const transactionCursor = useRef<TransactionPage['cursor']>();
  const transactionIndexReady = useRef(new Set<string>());
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsHasMore, setTransactionsHasMore] = useState(true);
  const snapshot = inventoryQuery.data ?? EMPTY_INVENTORY_SNAPSHOT;
  const tabs = snapshot.tabs.filter(isActiveInventoryRecord);
  const items = snapshot.items.filter(isActiveInventoryRecord);
  const transactions = (transactionsQuery.data ?? []).filter(isActiveInventoryRecord);
  const inventoryReady = Boolean(workspace && !inventoryQuery.isPending);

  useEffect(() => {
    if (!workspace) return;
    return subscribeToInventory(workspace.id, (nextSnapshot) => {
      queryClient.setQueryData<InventorySnapshot>(inventoryQueryKey, nextSnapshot);
    }, (error) => {
      setWorkspaceError(getWorkspaceErrorMessage(error));
    });
  }, [workspace?.id]);

  useEffect(() => { transactionCursor.current = undefined; setTransactionsHasMore(true); setTransactionsLoading(false); }, [workspace?.id]);

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
      void (async () => {
        if (cancelled) return;
        setAuthReady(false); setWorkspaceReady(false); setWorkspaceError(''); setCurrentUser(user ? mapFirebaseUser(user) : null); setWorkspace(null); setWorkspaceMember(null);
        if (!user) { setAuthReady(true); setWorkspaceReady(true); return; }
        try {
          const pending = pendingWorkspaceSetup.current;
          pendingWorkspaceSetup.current = null;
          const setup: WorkspaceSetup = pending || { workspaceName: `${getUserName(user)} workspace`, inviteCode: '' };
          const provisioned = await loadUserWorkspace(user, setup);
          if (!cancelled) { setWorkspace(provisioned.workspace); setWorkspaceMember(provisioned.member); }
        } catch (error) {
          if (!cancelled) setWorkspaceError(error instanceof Error && error.message === 'workspace-invite-invalid' ? 'That workspace invite code is invalid or expired.' : error instanceof Error && error.message === 'workspace-id-requires-invite' ? 'That is a workspace ID, not an invite code. Ask the workspace owner to generate an invite code and enter it in the invite-code field.' : getWorkspaceErrorMessage(error));
        } finally {
          if (!cancelled) { setWorkspaceReady(true); setAuthReady(true); }
        }
      })();
    });
    return () => { cancelled = true; unsubscribe(); };
  }, []);

  const updateInventory = (updater: (previous: InventorySnapshot) => InventorySnapshot) => {
    if (!workspace) return;
    const previous = queryClient.getQueryData<InventorySnapshot>(inventoryQueryKey) ?? EMPTY_INVENTORY_SNAPSHOT;
    const previousTransactions = queryClient.getQueryData<InventoryTransaction[]>(transactionsQueryKey) ?? [];
    const nextSnapshot = updater(previous);
    queryClient.setQueryData<InventorySnapshot>(inventoryQueryKey, nextSnapshot);
    const changedTransactions = nextSnapshot.transactions.filter((transaction) => !previous.transactions.some((candidate) => candidate.id === transaction.id && JSON.stringify(candidate) === JSON.stringify(transaction)));
    if (changedTransactions.length) queryClient.setQueryData<InventoryTransaction[]>(transactionsQueryKey, (existing = []) => [...changedTransactions, ...existing.filter((candidate) => !changedTransactions.some((transaction) => transaction.id === candidate.id))]);
    void persistInventoryDiff(workspace.id, previous, nextSnapshot)
      .then(async () => {
        transactionCursor.current = undefined;
        setTransactionsHasMore(true);
        queryClient.setQueryData<InventoryTransaction[]>(transactionsQueryKey, []);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: transactionsQueryKey, exact: true }),
        ]);
      })
      .catch((error) => {
        queryClient.setQueryData<InventorySnapshot>(inventoryQueryKey, previous);
        queryClient.setQueryData<InventoryTransaction[]>(transactionsQueryKey, previousTransactions);
        setWorkspaceError(getWorkspaceErrorMessage(error));
        void queryClient.invalidateQueries({ queryKey: inventoryQueryKey, exact: true });
      });
  };
  const applyAction = <T,>(action: (previous: InventorySnapshot) => { snapshot: InventorySnapshot; result: T }): T => {
    const previous = queryClient.getQueryData<InventorySnapshot>(inventoryQueryKey) ?? EMPTY_INVENTORY_SNAPSHOT;
    const { snapshot: nextSnapshot, result } = action(previous);
    if ('success' in (result as object) && (result as ActionResult).success) updateInventory(() => nextSnapshot);
    return result;
  };

  const login = async (email: string, password: string): Promise<ActionResult> => { pendingWorkspaceSetup.current = null; try { await signInWithEmailAndPassword(firebaseAuth, email.trim(), password); return { success: true }; } catch (error) { return { success: false, error: getAuthErrorMessage(error, 'sign in') }; } };
  const signUp = async (email: string, password: string, workspaceName: string, inviteCode = ''): Promise<ActionResult> => { pendingWorkspaceSetup.current = { workspaceName, inviteCode }; try { await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password); return { success: true }; } catch (error) { pendingWorkspaceSetup.current = null; return { success: false, error: getAuthErrorMessage(error, 'sign up') }; } };
  const loginWithGoogle = async (workspaceName = '', inviteCode = ''): Promise<ActionResult> => { pendingWorkspaceSetup.current = workspaceName.trim() || inviteCode.trim() ? { workspaceName, inviteCode } : null; try { await signInWithPopup(firebaseAuth, new GoogleAuthProvider()); return { success: true }; } catch (error) { pendingWorkspaceSetup.current = null; return { success: false, error: getAuthErrorMessage(error, 'continue with Google') }; } };
  const logout = async () => { pendingWorkspaceSetup.current = null; await signOut(firebaseAuth); };
  const createWorkspaceInviteAction = async (): Promise<InviteResult> => {
    if (!workspace || !workspaceMember || workspaceMember.role !== 'owner' || !currentUser) return { success: false, error: 'Only the workspace owner can invite members.' };
    try { return { success: true, code: await createWorkspaceInvite(workspace, currentUser) }; } catch (error) { return { success: false, error: getWorkspaceErrorMessage(error) }; }
  };

  const createTab = (name: string, type: InventoryTabType) => applyAction((previous) => createFolder(previous, name, type));
  const renameTab = (id: string, name: string) => applyAction((previous) => renameFolder(previous, id, name));
  const canDeleteInventory = workspaceMember?.role === 'owner' || workspaceMember?.permissions?.inventory?.delete === true;
  const deleteTab = (id: string): ActionResult => canDeleteInventory ? applyAction((previous) => softDeleteFolder(previous, id, currentUser?.id || 'unknown')) : { success: false, error: 'You do not have permission to delete folders.' };
  const createItem = (tabId: string, input: InventoryItemInput): CreateItemResult => currentUser ? applyAction((previous) => createInventoryItem(previous, tabId, input, currentUser)) : { success: false, error: 'Sign in before adding inventory.' };
  const deleteItem = (id: string): ActionResult => canDeleteInventory ? applyAction((previous) => softDeleteInventoryItem(previous, id, currentUser?.id || 'unknown')) : { success: false, error: 'You do not have permission to delete items.' };
  const editItem = (id: string, input: InventoryItemUpdateInput) => applyAction((previous) => updateInventoryItem(previous, id, input));
  const recordStockMovement = async (itemId: string, type: 'add' | 'deduct', quantity: number, note?: string): Promise<ActionResult> => {
    if (!currentUser || !workspace) return { success: false, error: 'Sign in before recording stock.' };
    const item = items.find((candidate) => candidate.id === itemId);
    if (!item) return { success: false, error: 'This item is no longer available. Refresh inventory and try again.' };
    try {
      const result = await commitStockMovement(workspace.id, item.tabId, item.id, type, quantity, note, currentUser);
      queryClient.setQueryData<InventorySnapshot>(inventoryQueryKey, (current = EMPTY_INVENTORY_SNAPSHOT) => ({
        ...current,
        items: current.items.map((candidate) => candidate.id === result.item.id ? result.item : candidate),
      }));
      queryClient.setQueryData<InventoryTransaction[]>(transactionsQueryKey, (current = []) => [result.movement, ...current.filter((movement) => movement.id !== result.movement.id)]);
      transactionCursor.current = undefined;
      setTransactionsHasMore(true);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: transactionsQueryKey, exact: true }),
      ]);
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (message.startsWith('inventory/insufficient-stock:')) {
        const available = Number(message.split(':')[1]);
        void queryClient.invalidateQueries({ queryKey: inventoryQueryKey, exact: true });
        return { success: false, error: `Only ${available} ${item.unit} are available now. The balance was updated by another user.` };
      }
      if (message === 'inventory/item-not-found' || message === 'inventory/folder-not-found') {
        void queryClient.invalidateQueries({ queryKey: inventoryQueryKey, exact: true });
        return { success: false, error: 'This item or folder is no longer available. Inventory has been refreshed.' };
      }
      if (message === 'inventory/invalid-quantity') return { success: false, error: 'Enter a quantity greater than zero.' };
      const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
      if (code === 'aborted') return { success: false, error: 'Someone updated this item at the same time. Please try again.' };
      return { success: false, error: getWorkspaceErrorMessage(error) };
    }
  };
  const addStock = (itemId: string, quantity: number, note?: string) => recordStockMovement(itemId, 'add', quantity, note);
  const deductStock = (itemId: string, quantity: number, note?: string) => recordStockMovement(itemId, 'deduct', quantity, note);
  const getItemTransactions = (itemId: string) => transactions.filter((transaction) => transaction.itemId === itemId);
  const loadTransactionsPage = async (reset = false) => {
    if (!workspace || transactionsLoading || (!reset && !transactionsHasMore)) return;
    setTransactionsLoading(true);
    try {
      if (reset) { transactionCursor.current = undefined; setTransactionsHasMore(true); queryClient.setQueryData<InventoryTransaction[]>(transactionsQueryKey, []); }
      let page: TransactionPage;
      try {
        if (!transactionIndexReady.current.has(workspace.id)) { await backfillTransactionWorkspaceIds(workspace.id, items); transactionIndexReady.current.add(workspace.id); }
        page = await loadTransactionsPageFromFirestore(workspace.id, 100, transactionCursor.current);
      } catch (error) {
        const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
        if (code !== 'failed-precondition' && code !== 'permission-denied') throw error;
        page = await loadNestedTransactionsPage(workspace.id, items);
        transactionCursor.current = undefined;
      }
      transactionCursor.current = page.cursor;
      setTransactionsHasMore(page.hasMore && page.transactions.length > 0);
      queryClient.setQueryData<InventoryTransaction[]>(transactionsQueryKey, (existing = []) => { const merged = new Map([...existing, ...page.transactions].map((transaction) => [transaction.id, transaction])); return [...merged.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)); });
    } catch (error) { setWorkspaceError(getWorkspaceErrorMessage(error)); }
    finally { setTransactionsLoading(false); }
  };

  const value = useMemo<InventoryContextValue>(() => ({ currentUser, authReady, workspace, workspaceMember, workspaceReady, inventoryReady, workspaceError, tabs, items, transactions, transactionsLoading, transactionsHasMore, loadTransactionsPage, login, signUp, loginWithGoogle, createWorkspaceInvite: createWorkspaceInviteAction, logout, createTab, renameTab, deleteTab, createInventoryItem: createItem, deleteInventoryItem: deleteItem, updateInventoryItem: editItem, addStock, deductStock, getItemTransactions }), [currentUser, authReady, workspace, workspaceMember, workspaceReady, inventoryReady, workspaceError, tabs, items, transactions, transactionsLoading, transactionsHasMore]);
  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>;
};

export const useInventory = () => {
  const context = useContext(InventoryContext);
  if (!context) throw new Error('useInventory must be used inside InventoryProvider');
  return context;
};
