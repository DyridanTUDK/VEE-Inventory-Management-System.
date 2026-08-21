import React, { useEffect, useMemo, useState } from 'react';
import { FolderPlus, PackageOpen } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '../../components/ui/button';
import { useInventory } from '../../context/InventoryContext';
import { InventoryItem, InventoryTab, InventoryTabType } from '../../types';
import { WorkspaceInviteModal } from '../shared-ui/WorkspaceInviteModal';
import { WorkspaceNavigation } from '../shared-ui/WorkspaceNavigation';
import { ConfirmationDialog, FolderModal, InventoryDetailDialog, InventoryEditItemModal, InventoryItemModal, MovementModal } from './InventoryDialogs';
import { InventoryHeader } from './InventoryHeader';
import { InventoryTable } from './InventoryTable';
import { StockMovementAudit } from './StockMovementAudit';
import { Reports } from '../reports/Reports';
import { Settings } from '../settings/Settings';
import { TeamAccessManagement } from '../team-access/TeamAccessManagement';

export type WorkspaceView = 'inventory' | 'movements' | 'reports' | 'team-access' | 'settings';

const EmptyInventory: React.FC<{ onCreateFolder: () => void }> = ({ onCreateFolder }) => (
  <main className="mx-auto flex max-w-[760px] flex-col items-center px-6 py-24 text-center">
    <div className="flex h-14 w-14 items-center justify-center rounded-md bg-[#EAF3FB] text-[#005AAA]"><PackageOpen className="h-7 w-7" /></div>
    <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#005AAA]">Inventory setup</p>
    <h1 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.05em] text-[#101820]">Create your first folder</h1>
    <p className="mt-2 max-w-md text-sm leading-6 text-[#667085]">This workspace is empty. Add a folder for a category, location, or any inventory grouping your team uses.</p>
    <Button type="button" onClick={onCreateFolder} className="mt-6"><FolderPlus className="h-4 w-4" /> New folder</Button>
  </main>
);

export const InventoryWorkspace: React.FC<{ view: WorkspaceView }> = ({ view }) => {
  const { currentUser, workspace, workspaceMember, workspaceError, tabs, items, transactions, transactionsLoading, transactionsHasMore, loadTransactionsPage, logout, createTab, renameTab, deleteTab, createInventoryItem, deleteInventoryItem, updateInventoryItem, addStock, deductStock, getItemTransactions } = useInventory();
  const navigate = useNavigate();
  const [selectedFolderId, setSelectedFolderId] = useState('');
  const [search, setSearch] = useState('');
  const [folderModal, setFolderModal] = useState<'create' | 'rename' | null>(null);
  const [folderName, setFolderName] = useState('');
  const [folderType, setFolderType] = useState<InventoryTabType>('custom');
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [movementItemId, setMovementItemId] = useState<string | null>(null);
  const [movementType, setMovementType] = useState<'add' | 'deduct'>('add');
  const [detailItemId, setDetailItemId] = useState<string | null>(null);
  const [editItemId, setEditItemId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [deleteFolderPending, setDeleteFolderPending] = useState<InventoryTab | null>(null);
  const [deleteItemPending, setDeleteItemPending] = useState<InventoryItem | null>(null);

  useEffect(() => {
    if (!tabs.some((tab) => tab.id === selectedFolderId)) setSelectedFolderId(tabs[0]?.id || '');
  }, [selectedFolderId, tabs]);

  useEffect(() => {
    if ((view === 'movements' || view === 'reports' || detailItemId) && !transactions.length) void loadTransactionsPage();
  }, [detailItemId, transactions.length, view]);

  const activeFolder = tabs.find((tab) => tab.id === selectedFolderId);
  const activeItems = useMemo(() => items.filter((item) => item.tabId === selectedFolderId), [items, selectedFolderId]);
  const activeTransactions = useMemo(() => transactions.filter((transaction) => transaction.tabId === selectedFolderId), [selectedFolderId, transactions]);
  const filteredItems = activeItems.filter((item) => [item.name, item.productCode].some((value) => value.toLowerCase().includes(search.trim().toLowerCase())));
  const movementItem = items.find((item) => item.id === movementItemId);
  const detailItem = items.find((item) => item.id === detailItemId);
  const editItem = items.find((item) => item.id === editItemId);
  const canDeleteInventory = workspaceMember?.role === 'owner' || workspaceMember?.permissions?.inventory?.delete === true;

  const goToView = (nextView: WorkspaceView) => { setMobileNavOpen(false); navigate({ to: nextView === 'inventory' ? '/inventory' : nextView === 'movements' ? '/movements' : nextView === 'reports' ? '/reports' : nextView === 'team-access' ? '/team-access' : '/settings' }); };
  const openCreateFolder = () => { setFormError(''); setFolderName(''); setFolderType('custom'); setFolderModal('create'); };
  const openRenameFolder = () => { if (!activeFolder) return; setFormError(''); setFolderName(activeFolder.name); setFolderType(activeFolder.type); setFolderModal('rename'); };
  const submitFolder = (name: string, type: InventoryTabType) => { const result = folderModal === 'create' ? createTab(name, type) : renameTab(selectedFolderId, name); if (!result.success) { setFormError(result.error || 'Unable to save folder.'); return; } if (folderModal === 'create' && result.tab) setSelectedFolderId(result.tab.id); setFolderModal(null); setFormError(''); };
  const submitItem = (name: string, productCode: string, unit: string, pricePerUnit: number, quantity: number) => { if (!activeFolder) { setFormError('Choose a folder before adding an item.'); return; } const result = createInventoryItem(activeFolder.id, { name, productCode, unit, pricePerUnit, quantity }); if (!result.success) { setFormError(result.error || 'Unable to save item.'); return; } setItemModalOpen(false); setFormError(''); if (result.item) setDetailItemId(result.item.id); };
  const submitMovement = async (quantity: number, note: string) => { if (!movementItemId) return; const result = movementType === 'add' ? await addStock(movementItemId, quantity, note) : await deductStock(movementItemId, quantity, note); if (!result.success) { setFormError(result.error || 'Unable to save movement.'); return; } setMovementItemId(null); setFormError(''); };
  const submitEditItem = (input: Parameters<typeof updateInventoryItem>[1]) => { if (!editItemId) return; const result = updateInventoryItem(editItemId, input); if (!result.success) { setFormError(result.error || 'Unable to update item.'); return; } setEditItemId(null); setFormError(''); };
  const requestDeleteFolder = () => { if (!canDeleteInventory) { setFormError('You do not have permission to delete folders.'); return; } if (activeFolder) setDeleteFolderPending(activeFolder); };
  const requestDeleteItem = (item: InventoryItem) => { if (!canDeleteInventory) { setFormError('You do not have permission to delete items.'); return; } setDeleteItemPending(item); };
  const confirmDeleteFolder = () => { if (!deleteFolderPending || !canDeleteInventory) return; const result = deleteTab(deleteFolderPending.id); setDeleteFolderPending(null); if (!result.success) setFormError(result.error || 'Unable to delete folder.'); else setFormError(''); };
  const confirmDeleteItem = () => { if (!deleteItemPending || !canDeleteInventory) return; const result = deleteInventoryItem(deleteItemPending.id); setDeleteItemPending(null); if (!result.success) setFormError(result.error || 'Unable to delete item.'); else { setDetailItemId(null); setFormError(''); } };
  const openMovement = (item: InventoryItem, type: 'add' | 'deduct') => { setFormError(''); setDetailItemId(null); setMovementItemId(item.id); setMovementType(type); };

  if (!currentUser) return null;
  const inventoryContent = tabs.length === 0 ? <EmptyInventory onCreateFolder={openCreateFolder} /> : activeFolder ? <>
    <InventoryHeader folders={tabs} items={items} activeFolderId={activeFolder.id} onSelectFolder={(folderId) => { setSelectedFolderId(folderId); setSearch(''); setFormError(''); }} onCreateFolder={openCreateFolder} />
    {formError && !folderModal && !itemModalOpen && !movementItem && <div className="mx-auto mt-3 flex max-w-[1440px] items-center justify-between px-4 text-xs text-[#B42318] sm:px-6 lg:px-7"><span>{formError}</span><Button type="button" variant="ghost" size="icon" onClick={() => setFormError('')} aria-label="Dismiss error" className="h-7 w-7" /></div>}
    <InventoryTable folder={activeFolder} items={activeItems} transactions={activeTransactions} filteredItems={filteredItems} search={search} onSearchChange={setSearch} onEnterInventory={() => { setFormError(''); setItemModalOpen(true); }} onRename={openRenameFolder} onDelete={requestDeleteFolder} canDelete={canDeleteInventory} onEdit={(item) => { setFormError(''); setDetailItemId(null); setEditItemId(item.id); }} onOpenItem={(item) => setDetailItemId(item.id)} onMovement={openMovement} />
  </> : <EmptyInventory onCreateFolder={openCreateFolder} />;

  const mainView = view === 'movements' ? <StockMovementAudit tabs={tabs} items={items} transactions={transactions} loading={transactionsLoading} hasMore={transactionsHasMore} error={workspaceError} onLoadMore={() => void loadTransactionsPage()} /> : view === 'reports' ? <Reports workspaceName={workspace?.name || ''} folders={tabs} items={items} transactions={transactions} loading={transactionsLoading} hasMore={transactionsHasMore} error={workspaceError} onLoadMore={() => void loadTransactionsPage()} /> : view === 'team-access' ? <TeamAccessManagement workspace={workspace} member={workspaceMember} onInvite={() => setInviteOpen(true)} /> : view === 'settings' ? <Settings workspace={workspace} currentUser={currentUser} /> : inventoryContent;
  return <div className="min-h-screen bg-[#F2F4F7] text-[#221F1F]"><div className="flex min-h-screen"><WorkspaceNavigation currentUser={currentUser} workspace={workspace} workspaceMember={workspaceMember} view={view} mobileOpen={mobileNavOpen} onToggleMobile={() => setMobileNavOpen((open) => !open)} onNavigate={goToView} onInvite={() => setInviteOpen(true)} onLogout={() => void logout()}>{mainView}</WorkspaceNavigation></div>{folderModal && <FolderModal mode={folderModal} initialName={folderName} initialType={folderType} error={formError} onClose={() => { setFolderModal(null); setFormError(''); }} onSubmit={submitFolder} />}{itemModalOpen && activeFolder && <InventoryItemModal folderName={activeFolder.name} error={formError} onClose={() => { setItemModalOpen(false); setFormError(''); }} onSubmit={submitItem} />}{editItem && <InventoryEditItemModal item={editItem} error={formError} canDelete={canDeleteInventory} onClose={() => { setEditItemId(null); setFormError(''); }} onSubmit={submitEditItem} onDelete={() => { setEditItemId(null); requestDeleteItem(editItem); }} />}{movementItem && <MovementModal item={movementItem} type={movementType} error={formError} onClose={() => { setMovementItemId(null); setFormError(''); }} onSubmit={submitMovement} />}{inviteOpen && <WorkspaceInviteModal onClose={() => setInviteOpen(false)} />}{deleteFolderPending && <ConfirmationDialog title={`Delete ${deleteFolderPending.name}?`} description="This folder and its child inventory records will be hidden with a soft delete. Existing data is not hard-deleted." confirmLabel="Delete folder" onClose={() => setDeleteFolderPending(null)} onConfirm={confirmDeleteFolder} />}{deleteItemPending && <ConfirmationDialog title={`Delete ${deleteItemPending.name}?`} description="This item and its movement history will be soft-deleted. Existing data is not hard-deleted." confirmLabel="Delete item" onClose={() => setDeleteItemPending(null)} onConfirm={confirmDeleteItem} />}{detailItem && activeFolder && <InventoryDetailDialog item={detailItem} folderName={activeFolder.name} transactions={getItemTransactions(detailItem.id)} canDelete={canDeleteInventory} onClose={() => setDetailItemId(null)} onAdd={() => openMovement(detailItem, 'add')} onDeduct={() => openMovement(detailItem, 'deduct')} onDelete={() => requestDeleteItem(detailItem)} />}</div>;
};
