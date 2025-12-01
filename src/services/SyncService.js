import { getDB } from '../database/db';
import { db, auth } from '../firebase/config';
import { collection, doc, setDoc, updateDoc, deleteDoc, getDocs, query, where } from 'firebase/firestore';
import NetInfo from '@react-native-community/netinfo';

const localDB = getDB();

export const syncPush = async () => {
    try {
        console.log('Starting Sync Push...');
        const queue = localDB.getAllSync('SELECT * FROM sync_queue ORDER BY timestamp ASC');
        if (queue.length === 0) {
            console.log('Sync Queue empty.');
            return;
        }

        const state = await NetInfo.fetch();
        if (!state.isConnected) {
            console.log('No internet connection for Sync Push.');
            return;
        }

        for (const item of queue) {
            const { id, action, collection: colName, docId, data } = item;
            const parsedData = JSON.parse(data);

            try {
                console.log(`Processing item ${id}: ${action} on ${colName}/${docId}`);
                const docRef = doc(db, colName, docId);

                if (action === 'CREATE') {
                    await setDoc(docRef, parsedData);
                } else if (action === 'UPDATE') {
                    await updateDoc(docRef, parsedData);
                } else if (action === 'DELETE') {
                    await deleteDoc(docRef);
                }

                // Remove from queue on success
                localDB.runSync('DELETE FROM sync_queue WHERE id = ?', [id]);
                console.log(`Item ${id} synced successfully.`);
            } catch (error) {
                console.error(`Error syncing item ${id}:`, error);
            }
        }
    } catch (error) {
        console.error("Sync Push Error: ", error);
    }
};

export const syncPull = async (userId) => {
    try {
        console.log(`Starting Sync Pull for User: ${userId}`);

        const state = await NetInfo.fetch();
        if (!state.isConnected) {
            console.log('No internet connection for Sync Pull.');
            return;
        }

        // 1. Fetch User's Groups
        console.log('Fetching user groups from Firestore...');
        const q = query(collection(db, 'groups'), where('members', 'array-contains', userId));
        const querySnapshot = await getDocs(q);
        console.log(`Fetched ${querySnapshot.size} groups.`);

        for (const docSnap of querySnapshot.docs) {
            const groupData = docSnap.data();
            const groupId = docSnap.id;

            // Upsert Group to Local DB
            localDB.runSync(
                `INSERT OR REPLACE INTO groups (id, name, createdBy, createdAt, totalExpense, members, synced) 
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
                [
                    groupId,
                    groupData.name,
                    groupData.createdBy,
                    groupData.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                    groupData.totalExpense || 0,
                    JSON.stringify(groupData.members || []),
                ]
            );

            // 2. Fetch Expenses for this Group
            const expenseQ = query(collection(db, 'expenses'), where('groupId', '==', groupId));
            const expenseSnap = await getDocs(expenseQ);

            for (const expDoc of expenseSnap.docs) {
                const expData = expDoc.data();
                localDB.runSync(
                    `INSERT OR REPLACE INTO expenses (id, groupId, description, amount, payerId, splitType, splitDetails, createdAt, synced)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
                    [
                        expDoc.id,
                        groupId,
                        expData.description,
                        expData.amount,
                        expData.payerId,
                        expData.splitType,
                        JSON.stringify(expData.splitDetails || {}),
                        expData.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                    ]
                );
            }

            // 3. Fetch Activities for this Group
            const activityQ = query(collection(db, 'activities'), where('groupId', '==', groupId));
            const activitySnap = await getDocs(activityQ);

            for (const actDoc of activitySnap.docs) {
                const actData = actDoc.data();
                localDB.runSync(
                    `INSERT OR REPLACE INTO activities (id, groupId, message, type, createdBy, createdAt, synced)
           VALUES (?, ?, ?, ?, ?, ?, 1)`,
                    [
                        actDoc.id,
                        groupId,
                        actData.message,
                        actData.type,
                        actData.createdBy,
                        actData.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                    ]
                );
            }
        }
        console.log('Sync Pull Completed');
    } catch (error) {
        console.error("Sync Pull Error: ", error);
    }
};

export const startSync = (userId) => {
    // Initial Sync
    syncPush();
    if (userId) syncPull(userId);

    // Listen for network changes
    const unsubscribe = NetInfo.addEventListener(state => {
        if (state.isConnected) {
            syncPush();
            if (userId) syncPull(userId);
        }
    });

    // Periodic Sync (every 2 minutes)
    const interval = setInterval(() => {
        syncPush();
        if (userId) syncPull(userId);
    }, 2 * 60 * 1000);

    return () => {
        unsubscribe();
        clearInterval(interval);
    };
};
