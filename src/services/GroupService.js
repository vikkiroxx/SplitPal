import { db } from '../firebase/config'; // Keep for direct reads if needed, but mostly use local DB
import { getDB } from '../database/db';
import { collection, addDoc, query, where, getDocs, doc, updateDoc, arrayUnion, serverTimestamp } from 'firebase/firestore';
import * as SQLite from 'expo-sqlite';
import { logActivity } from './ActivityService';

const localDB = getDB();

export const createGroup = async (name, currentUserId) => {
    try {
        const id = Date.now().toString(); // Temporary ID for local
        const createdAt = new Date().toISOString();
        const members = JSON.stringify([currentUserId]);

        // 1. Save to Local DB
        localDB.runSync(
            'INSERT INTO groups (id, name, createdBy, createdAt, totalExpense, members, synced) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [id, name, currentUserId, createdAt, 0, members, 0]
        );

        // 2. Add to Sync Queue
        const data = JSON.stringify({ name, members: [currentUserId], createdBy: currentUserId, createdAt, totalExpense: 0 });
        localDB.runSync(
            'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
            ['CREATE', 'groups', id, data, Date.now()]
        );

        // Log Activity
        await logActivity(id, `Group "${name}" created`, 'GROUP', currentUserId);

        return id;
    } catch (error) {
        console.error("Error creating group locally: ", error);
        throw error;
    }
};

export const updateGroup = async (groupId, newName) => {
    try {
        // 1. Update Local DB
        localDB.runSync('UPDATE groups SET name = ?, synced = 0 WHERE id = ?', [newName, groupId]);

        // 2. Add to Sync Queue
        localDB.runSync(
            'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
            ['UPDATE', 'groups', groupId, JSON.stringify({ name: newName }), Date.now()]
        );

        return true;
    } catch (error) {
        console.error("Error updating group locally: ", error);
        throw error;
    }
};

export const deleteGroup = async (groupId) => {
    try {
        // 1. Delete from Local DB
        localDB.runSync('DELETE FROM groups WHERE id = ?', [groupId]);
        // Also delete related data? For now, let's just delete the group. 
        // Ideally, we should cascade delete expenses/activities or handle them.
        // The sync service might handle remote deletion if we queue it.

        // 2. Add to Sync Queue
        localDB.runSync(
            'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
            ['DELETE', 'groups', groupId, JSON.stringify({}), Date.now()]
        );

        return true;
    } catch (error) {
        console.error("Error deleting group locally: ", error);
        throw error;
    }
};

export const getUserGroups = async (userId) => {
    try {
        // Read from Local DB
        const result = localDB.getAllSync('SELECT * FROM groups');
        // Filter manually for members array containing userId since SQLite doesn't have array-contains
        // This is a simple implementation. For better performance, use a junction table.
        const userGroups = result.filter(group => {
            const members = JSON.parse(group.members || '[]');
            return members.includes(userId);
        });
        return userGroups;
    } catch (error) {
        console.error("Error fetching user groups locally: ", error);
        throw error;
    }
};

import { sendPushNotification } from './NotificationService';

// ... imports

export const addMemberToGroup = async (groupId, memberId) => {
    try {
        // 1. Update Local DB
        const group = localDB.getFirstSync('SELECT * FROM groups WHERE id = ?', [groupId]);
        if (group) {
            const members = JSON.parse(group.members || '[]');
            if (!members.includes(memberId)) {
                members.push(memberId);
                localDB.runSync('UPDATE groups SET members = ?, synced = 0 WHERE id = ?', [JSON.stringify(members), groupId]);

                // 2. Add to Sync Queue
                localDB.runSync(
                    'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
                    ['UPDATE', 'groups', groupId, JSON.stringify({ members: members }), Date.now()]
                );

                // Log Activity
                const user = localDB.getFirstSync('SELECT displayName, email FROM users WHERE id = ?', [memberId]);
                const name = user?.displayName || user?.email || 'A new member';
                await logActivity(groupId, `${name} was added to the group`, 'MEMBER', 'SYSTEM');

                // Send Push Notification to the new member
                // We need to fetch the user's push token from Firestore (since local DB might not have it yet if we just added them by ID)
                // However, getGroupMembers tries to fetch from Firestore if missing locally.
                // Let's try to get the user object which might have the token if we synced users properly.
                // For now, we'll try to fetch the user document directly from Firestore to get the token.
                try {
                    const userDoc = await getDocs(query(collection(db, 'users'), where('__name__', '==', memberId)));
                    if (!userDoc.empty) {
                        const userData = userDoc.docs[0].data();
                        if (userData.pushToken) {
                            sendPushNotification(
                                userData.pushToken,
                                "You've been added to a group!",
                                `You are now a member of "${group.name}"`
                            );
                        }
                    }
                } catch (e) {
                    console.error("Error sending welcome notification:", e);
                }
            }
        }
    } catch (error) {
        console.error("Error adding member locally: ", error);
        throw error;
    }
};

export const getGroupMembers = async (groupId) => {
    try {
        const group = localDB.getFirstSync('SELECT * FROM groups WHERE id = ?', [groupId]);
        if (!group) return [];

        const memberIds = JSON.parse(group.members || '[]');
        if (memberIds.length === 0) return [];

        // Check local users table first
        const placeholders = memberIds.map(() => '?').join(',');
        const localUsers = localDB.getAllSync(`SELECT * FROM users WHERE id IN (${placeholders})`, memberIds);

        // If we have all users locally, return them
        if (localUsers.length === memberIds.length) {
            return localUsers.map(u => ({
                ...u,
                name: u.displayName || u.email
            }));
        }

        // Otherwise, fetch missing from Firestore (fallback/hybrid approach)
        const missingIds = memberIds.filter(id => !localUsers.find(u => u.id === id));
        if (missingIds.length > 0) {
            const q = query(collection(db, 'users'), where('__name__', 'in', missingIds));
            const querySnapshot = await getDocs(q);
            const fetchedUsers = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            // Cache fetched users to local DB
            fetchedUsers.forEach(u => {
                localDB.runSync(
                    'INSERT OR REPLACE INTO users (id, email, displayName, photoURL, createdAt) VALUES (?, ?, ?, ?, ?)',
                    [u.id, u.email, u.displayName, u.photoURL, u.createdAt?.toDate?.()?.toISOString() || new Date().toISOString()]
                );
            });

            return [...localUsers, ...fetchedUsers].map(u => ({
                ...u,
                name: u.displayName || u.email
            }));
        }

        return localUsers.map(u => ({
            ...u,
            name: u.displayName || u.email
        }));
    } catch (error) {
        console.error("Error fetching group members: ", error);
        throw error;
    }
};
