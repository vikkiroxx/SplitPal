import { getDB } from '../database/db';

const localDB = getDB();

export const logActivity = async (groupId, message, type, userId) => {
    try {
        const id = Date.now().toString();
        const createdAt = new Date().toISOString();

        // 1. Save to Local DB
        localDB.runSync(
            'INSERT INTO activities (id, groupId, message, type, createdBy, createdAt, synced) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [id, groupId, message, type, userId, createdAt, 0]
        );

        // 2. Add to Sync Queue
        const data = JSON.stringify({ groupId, message, type, createdBy: userId, createdAt });
        localDB.runSync(
            'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
            ['CREATE', 'activities', id, data, Date.now()]
        );

        return id;
    } catch (error) {
        console.error("Error logging activity locally: ", error);
        // Don't throw, just log error so main flow isn't interrupted
    }
};

export const getGroupActivities = async (groupId) => {
    try {
        const activities = localDB.getAllSync('SELECT * FROM activities WHERE groupId = ? ORDER BY createdAt DESC', [groupId]);
        return activities;
    } catch (error) {
        console.error("Error fetching group activities locally: ", error);
        return [];
    }
};

export const getAllActivities = async () => {
    try {
        const activities = localDB.getAllSync('SELECT * FROM activities ORDER BY createdAt DESC');
        return activities;
    } catch (error) {
        console.error("Error fetching all activities locally: ", error);
        return [];
    }
};
