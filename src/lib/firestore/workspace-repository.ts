import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { firebaseDb } from '../firebase';
import { AuthenticatedUser, DEFAULT_WORKSPACE_PERMISSIONS, Workspace, WorkspaceMember, WorkspaceMemberRole, WorkspacePermissions } from '../../types';
import { inventoryTimestamp, makeInventoryId } from '../inventory/inventory-actions';

export interface WorkspaceSetup { workspaceName: string; inviteCode: string }

const getUserName = (user: User) => user.displayName?.trim() || user.email?.split('@')[0] || 'VEE user';

export const readWorkspace = async (workspaceId: string): Promise<Workspace | null> => {
  const snapshot = await getDoc(doc(firebaseDb, 'workspaces', workspaceId));
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  return { id: snapshot.id, name: String(data.name || 'VEE workspace'), ownerId: String(data.ownerId || ''), createdAt: String(data.createdAt || inventoryTimestamp()), deletedAt: data.deletedAt ? String(data.deletedAt) : null };
};

export const readWorkspaceMember = async (workspaceId: string, userId: string): Promise<WorkspaceMember | null> => {
  const snapshot = await getDoc(doc(firebaseDb, 'workspaces', workspaceId, 'members', userId));
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  return { uid: snapshot.id, workspaceId, name: String(data.name || 'VEE user'), email: String(data.email || ''), role: data.role === 'owner' ? 'owner' : 'member', joinedAt: String(data.joinedAt || inventoryTimestamp()), deletedAt: data.deletedAt ? String(data.deletedAt) : null, permissions: { ...DEFAULT_WORKSPACE_PERMISSIONS, ...(data.permissions || {}) } as WorkspacePermissions };
};

export const provisionWorkspace = async (user: User, setup: WorkspaceSetup): Promise<{ workspace: Workspace; member: WorkspaceMember }> => {
  if (setup.inviteCode.trim()) return joinWorkspace(user, setup.inviteCode);
  if (/^workspace-\d+-[a-z0-9]+$/i.test(setup.workspaceName.trim())) throw new Error('workspace-id-requires-invite');
  const workspaceId = makeInventoryId('workspace');
  const createdAt = inventoryTimestamp();
  const workspace: Workspace = { id: workspaceId, name: setup.workspaceName.trim() || `${getUserName(user)} workspace`, ownerId: user.uid, createdAt, deletedAt: null };
  const member: WorkspaceMember = { uid: user.uid, workspaceId, name: getUserName(user), email: user.email || '', role: 'owner', joinedAt: createdAt, deletedAt: null, permissions: DEFAULT_WORKSPACE_PERMISSIONS };
  const batch = writeBatch(firebaseDb);
  batch.set(doc(firebaseDb, 'users', user.uid), { uid: user.uid, email: user.email || '', name: getUserName(user), workspaceId, deletedAt: null, updatedAt: serverTimestamp() }, { merge: true });
  batch.set(doc(firebaseDb, 'workspaces', workspaceId), workspace);
  batch.set(doc(firebaseDb, 'workspaces', workspaceId, 'members', user.uid), member);
  await batch.commit();
  return { workspace, member };
};

const joinWorkspace = async (user: User, inviteCode: string): Promise<{ workspace: Workspace; member: WorkspaceMember }> => {
  const normalizedCode = inviteCode.trim().toUpperCase();
  const inviteSnapshot = await getDoc(doc(firebaseDb, 'workspaceInvites', normalizedCode));
  if (!inviteSnapshot.exists() || inviteSnapshot.data().active !== true || inviteSnapshot.data().deletedAt) throw new Error('workspace-invite-invalid');
  const invite = inviteSnapshot.data();
  const workspaceId = String(invite.workspaceId || '');
  if (!workspaceId) throw new Error('workspace-invite-invalid');
  const joinedAt = inventoryTimestamp();
  // The invite is readable before membership exists. Create the member first;
  // reading the full workspace document is only valid after that write.
  const workspaceFromInvite: Workspace = { id: workspaceId, name: String(invite.workspaceName || 'VEE workspace'), ownerId: '', createdAt: String(invite.createdAt || joinedAt), deletedAt: null };
  const member: WorkspaceMember = { uid: user.uid, workspaceId, name: getUserName(user), email: user.email || '', role: 'member', joinedAt, deletedAt: null, permissions: DEFAULT_WORKSPACE_PERMISSIONS };
  const batch = writeBatch(firebaseDb);
  batch.set(doc(firebaseDb, 'users', user.uid), { uid: user.uid, email: user.email || '', name: getUserName(user), workspaceId, deletedAt: null, updatedAt: serverTimestamp() }, { merge: true });
  batch.set(doc(firebaseDb, 'workspaces', workspaceId, 'members', user.uid), { ...member, inviteCode: normalizedCode }, { merge: true });
  await batch.commit();
  return { workspace: (await readWorkspace(workspaceId)) || workspaceFromInvite, member };
};

export const loadUserWorkspace = async (user: User, setup: WorkspaceSetup): Promise<{ workspace: Workspace; member: WorkspaceMember }> => {
  // An invite is an explicit join request. It must take precedence over any
  // existing profile workspace and can never fall back to creating a workspace.
  if (setup.inviteCode.trim()) return joinWorkspace(user, setup.inviteCode);
  const profileSnapshot = await getDoc(doc(firebaseDb, 'users', user.uid));
  const profile = profileSnapshot.exists() ? profileSnapshot.data() : undefined;
  if (profile?.workspaceId) {
    const workspace = await readWorkspace(String(profile.workspaceId));
    const member = workspace && !workspace.deletedAt ? await readWorkspaceMember(workspace.id, user.uid) : null;
    if (workspace && member && !member.deletedAt) return { workspace, member };
  }
  return provisionWorkspace(user, setup);
};

export const createWorkspaceInvite = async (workspace: Workspace, user: AuthenticatedUser) => {
  const code = Math.random().toString(36).slice(2, 10).toUpperCase();
  await setDoc(doc(firebaseDb, 'workspaceInvites', code), { code, workspaceId: workspace.id, workspaceName: workspace.name, createdBy: user.id, active: true, deletedAt: null, createdAt: inventoryTimestamp() });
  return code;
};

export const loadWorkspaceMembers = async (workspaceId: string): Promise<WorkspaceMember[]> => {
  const snapshots = await getDocs(collection(firebaseDb, 'workspaces', workspaceId, 'members'));
  return snapshots.docs.map((snapshot) => {
    const data = snapshot.data();
    return { uid: snapshot.id, workspaceId, name: String(data.name || 'VEE user'), email: String(data.email || ''), role: (data.role === 'owner' ? 'owner' : 'member') as WorkspaceMemberRole, joinedAt: String(data.joinedAt || inventoryTimestamp()), deletedAt: data.deletedAt ? String(data.deletedAt) : null, permissions: { ...DEFAULT_WORKSPACE_PERMISSIONS, ...(data.permissions || {}) } as WorkspacePermissions };
  }).filter((member) => !member.deletedAt);
};

export const updateWorkspaceMemberPermissions = async (workspaceId: string, memberId: string, permissions: WorkspacePermissions) => {
  await setDoc(doc(firebaseDb, 'workspaces', workspaceId, 'members', memberId), { permissions, updatedAt: serverTimestamp() }, { merge: true });
};
