import { getDB } from '../database/db';
import { db } from '../firebase/config';
import { collection, query, where, getDocs, deleteDoc, doc, writeBatch } from 'firebase/firestore';

const localDB = getDB();

export const clearAllTestingData = async (userId) => {
    if (!userId) return;

    console.log('Starting data cleanup...');

    try {
        // 1. Clear Firestore Data
        // Fetch all groups the user is part of
        const groupsQ = query(collection(db, 'groups'), where('members', 'array-contains', userId));
        const groupsSnap = await getDocs(groupsQ);

        const batch = writeBatch(db);
        let batchCount = 0;

        for (const groupDoc of groupsSnap.docs) {
            const groupId = groupDoc.id;

            // Delete Expenses for this group
            const expensesQ = query(collection(db, 'expenses'), where('groupId', '==', groupId));
            const expensesSnap = await getDocs(expensesQ);
            expensesSnap.forEach((doc) => {
                batch.delete(doc.ref);
                batchCount++;
            });

            // Delete Activities for this group
            const activitiesQ = query(collection(db, 'activities'), where('groupId', '==', groupId));
            const activitiesSnap = await getDocs(activitiesQ);
            activitiesSnap.forEach((doc) => {
                batch.delete(doc.ref);
                batchCount++;
            });

            // Delete the Group itself
            batch.delete(groupDoc.ref);
            batchCount++;
        }

        if (batchCount > 0) {
            await batch.commit();
            console.log(`Deleted ${batchCount} documents from Firestore.`);
        }

        // 2. Clear Local SQLite Data
        localDB.runSync('DELETE FROM groups');
        localDB.runSync('DELETE FROM expenses');
        localDB.runSync('DELETE FROM activities');
        localDB.runSync('DELETE FROM recurring_expenses');
        localDB.runSync('DELETE FROM sync_queue');

        console.log('Local database cleared.');

        return true;
    } catch (error) {
        console.error('Error clearing data:', error);
        throw error;
    }
};
