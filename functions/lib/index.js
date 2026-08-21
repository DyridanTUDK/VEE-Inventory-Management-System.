"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateWorkspaceUser = exports.createWorkspaceUser = void 0;
const app_1 = require("firebase-admin/app");
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
if (!(0, app_1.getApps)().length)
    (0, app_1.initializeApp)();
const auth = (0, auth_1.getAuth)();
const db = (0, firestore_1.getFirestore)();
const defaultPermissions = () => ({
    inventory: { read: true, write: true, delete: false },
    movements: { read: true, write: false, delete: false },
    reports: { read: true, write: false, delete: false },
    settings: { read: false, write: false, delete: false },
    teamAccess: { read: false, write: false, delete: false },
});
const requireOwner = async (workspaceId, uid) => {
    const member = await db.doc(`workspaces/${workspaceId}/members/${uid}`).get();
    if (!member.exists || member.data()?.role !== 'owner' || member.data()?.deletedAt)
        throw new https_1.HttpsError('permission-denied', 'Only the workspace owner can manage users.');
};
exports.createWorkspaceUser = (0, https_1.onCall)(async (request) => {
    if (!request.auth)
        throw new https_1.HttpsError('unauthenticated', 'Sign in first.');
    const { workspaceId, name, email, password, permissions } = request.data;
    if (!workspaceId || !name?.trim() || !email?.trim() || !password || password.length < 6)
        throw new https_1.HttpsError('invalid-argument', 'Enter a name, email, and a password with at least 6 characters.');
    await requireOwner(workspaceId, request.auth.uid);
    let user;
    try {
        user = await auth.createUser({ email: email.trim().toLowerCase(), password, displayName: name.trim() });
    }
    catch (error) {
        throw new https_1.HttpsError('already-exists', error instanceof Error ? error.message : 'That email is already in use.');
    }
    const joinedAt = new Date().toISOString();
    const member = { uid: user.uid, workspaceId, name: name.trim(), email: user.email || email.trim().toLowerCase(), role: 'member', joinedAt, deletedAt: null, permissions: permissions || defaultPermissions() };
    try {
        const batch = db.batch();
        batch.set(db.doc(`users/${user.uid}`), { uid: user.uid, email: member.email, name: member.name, workspaceId, deletedAt: null, updatedAt: firestore_1.FieldValue.serverTimestamp() });
        batch.set(db.doc(`workspaces/${workspaceId}/members/${user.uid}`), member);
        await batch.commit();
    }
    catch (error) {
        await auth.deleteUser(user.uid);
        throw new https_1.HttpsError('internal', error instanceof Error ? error.message : 'Unable to attach the user to the workspace.');
    }
    return { member };
});
exports.updateWorkspaceUser = (0, https_1.onCall)(async (request) => {
    if (!request.auth)
        throw new https_1.HttpsError('unauthenticated', 'Sign in first.');
    const { workspaceId, uid, name, password, permissions } = request.data;
    if (!workspaceId || !uid || !permissions)
        throw new https_1.HttpsError('invalid-argument', 'User and permissions are required.');
    await requireOwner(workspaceId, request.auth.uid);
    const updates = { permissions, updatedAt: firestore_1.FieldValue.serverTimestamp() };
    if (name?.trim()) {
        updates.name = name.trim();
        await auth.updateUser(uid, { displayName: name.trim() });
    }
    if (password?.trim()) {
        if (password.length < 6)
            throw new https_1.HttpsError('invalid-argument', 'Password must have at least 6 characters.');
        await auth.updateUser(uid, { password });
    }
    await db.doc(`workspaces/${workspaceId}/members/${uid}`).set(updates, { merge: true });
    return { success: true };
});
