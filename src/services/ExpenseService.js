import { getDB } from '../database/db';
import { logActivity } from './ActivityService';
import { sendPushNotification } from './NotificationService';
import { getGroupMembers } from './GroupService';

const localDB = getDB();

export const addExpense = async (groupId, expenseData) => {
    try {
        const id = Date.now().toString();
        const createdAt = new Date().toISOString();
        const { description, amount, payerId, splitType, splitDetails, category } = expenseData;

        // 1. Save to Local DB
        localDB.runSync(
            'INSERT INTO expenses (id, groupId, description, amount, payerId, splitType, splitDetails, category, createdAt, synced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [id, groupId, description, amount, payerId, splitType, JSON.stringify(splitDetails), category || 'General', createdAt, 0]
        );

        // 2. Update Group Total Expense Locally (Only if group exists)
        if (groupId) {
            const group = localDB.getFirstSync('SELECT totalExpense FROM groups WHERE id = ?', [groupId]);
            const newTotal = (group?.totalExpense || 0) + amount;
            localDB.runSync('UPDATE groups SET totalExpense = ? WHERE id = ?', [newTotal, groupId]);
        }

        // 3. Add to Sync Queue (Expense)
        localDB.runSync(
            'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
            ['CREATE', 'expenses', id, JSON.stringify({ ...expenseData, category: category || 'General', groupId, createdAt }), Date.now()]
        );

        // 4. Add to Sync Queue (Group Total)
        if (groupId) {
            localDB.runSync(
                'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
                ['UPDATE', 'groups', groupId, JSON.stringify({ totalExpense: (localDB.getFirstSync('SELECT totalExpense FROM groups WHERE id = ?', [groupId])?.totalExpense || 0) }), Date.now()]
            );
        }

        // Log Activity
        await logActivity(groupId, `Added expense "${description}" for ₹${amount}`, 'EXPENSE', payerId);

        // Send Push Notifications
        // We do this asynchronously so it doesn't block the UI
        if (groupId) {
            getGroupMembers(groupId).then(members => {
                members.forEach(member => {
                    if (member.id !== payerId && member.pushToken) {
                        sendPushNotification(
                            member.pushToken,
                            "New Expense Added",
                            `Someone added "${description}" (₹${amount})`
                        );
                    }
                });
            }).catch(err => console.error("Error sending notifications:", err));
        }

        return id;
    } catch (error) {
        console.error("Error adding expense locally: ", error);
        throw error;
    }
};

export const updateExpense = async (expenseId, groupId, expenseData) => {
    try {
        const { description, amount, payerId, splitType, splitDetails, category } = expenseData;

        // Get old expense to adjust total
        const oldExpense = localDB.getFirstSync('SELECT amount FROM expenses WHERE id = ?', [expenseId]);
        const oldAmount = oldExpense?.amount || 0;

        // 1. Update Local DB
        localDB.runSync(
            'UPDATE expenses SET description = ?, amount = ?, payerId = ?, splitType = ?, splitDetails = ?, category = ?, synced = 0 WHERE id = ?',
            [description, amount, payerId, splitType, JSON.stringify(splitDetails), category || 'General', expenseId]
        );

        // 2. Update Group Total Expense Locally
        if (groupId) {
            const group = localDB.getFirstSync('SELECT totalExpense FROM groups WHERE id = ?', [groupId]);
            const newTotal = (group?.totalExpense || 0) - oldAmount + amount;
            localDB.runSync('UPDATE groups SET totalExpense = ? WHERE id = ?', [newTotal, groupId]);
        }

        // 3. Add to Sync Queue
        localDB.runSync(
            'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
            ['UPDATE', 'expenses', expenseId, JSON.stringify({ ...expenseData, category: category || 'General', groupId }), Date.now()]
        );

        // 4. Add to Sync Queue (Group Total)
        if (groupId) {
            localDB.runSync(
                'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
                ['UPDATE', 'groups', groupId, JSON.stringify({ totalExpense: (localDB.getFirstSync('SELECT totalExpense FROM groups WHERE id = ?', [groupId])?.totalExpense || 0) }), Date.now()]
            );
        }

        // Log Activity
        await logActivity(groupId, `Updated expense "${description}"`, 'EXPENSE', payerId);

    } catch (error) {
        console.error("Error updating expense locally: ", error);
        throw error;
    }
};

export const deleteExpense = async (expenseId, groupId) => {
    try {
        // Get expense to adjust total
        const expense = localDB.getFirstSync('SELECT amount, description, payerId FROM expenses WHERE id = ?', [expenseId]);
        const amount = expense?.amount || 0;

        // 1. Delete from Local DB
        localDB.runSync('DELETE FROM expenses WHERE id = ?', [expenseId]);

        // 2. Update Group Total Expense Locally
        if (groupId) {
            const group = localDB.getFirstSync('SELECT totalExpense FROM groups WHERE id = ?', [groupId]);
            const newTotal = (group?.totalExpense || 0) - amount;
            localDB.runSync('UPDATE groups SET totalExpense = ? WHERE id = ?', [newTotal, groupId]);
        }

        // 3. Add to Sync Queue
        localDB.runSync(
            'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
            ['DELETE', 'expenses', expenseId, JSON.stringify({}), Date.now()]
        );

        // 4. Add to Sync Queue (Group Total)
        if (groupId) {
            localDB.runSync(
                'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
                ['UPDATE', 'groups', groupId, JSON.stringify({ totalExpense: (localDB.getFirstSync('SELECT totalExpense FROM groups WHERE id = ?', [groupId])?.totalExpense || 0) }), Date.now()]
            );
        }

        // Log Activity
        await logActivity(groupId, `Deleted expense "${expense?.description}"`, 'EXPENSE', expense?.payerId || 'SYSTEM');

    } catch (error) {
        console.error("Error deleting expense locally: ", error);
        throw error;
    }
};

export const getGroupExpenses = async (groupId) => {
    try {
        const expenses = localDB.getAllSync('SELECT * FROM expenses WHERE groupId = ? ORDER BY createdAt DESC', [groupId]);
        return expenses.map(e => ({
            ...e,
            splitDetails: JSON.parse(e.splitDetails || '{}')
        }));
    } catch (error) {
        console.error("Error fetching group expenses locally: ", error);
        throw error;
    }
};
