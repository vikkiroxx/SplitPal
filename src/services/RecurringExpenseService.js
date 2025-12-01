import { getDB } from '../database/db';
import { addExpense } from './ExpenseService';
import { logActivity } from './ActivityService';

const localDB = getDB();

export const addRecurringExpense = async (groupId, expenseData) => {
    try {
        const id = Date.now().toString();
        const createdAt = new Date().toISOString();
        const { description, amount, payerId, splitType, splitDetails, frequency } = expenseData;

        // Calculate next due date based on frequency
        let nextDueDate = new Date();
        if (frequency === 'DAILY') nextDueDate.setDate(nextDueDate.getDate() + 1);
        if (frequency === 'WEEKLY') nextDueDate.setDate(nextDueDate.getDate() + 7);
        if (frequency === 'MONTHLY') nextDueDate.setMonth(nextDueDate.getMonth() + 1);

        // 1. Save to Local DB
        localDB.runSync(
            'INSERT INTO recurring_expenses (id, groupId, description, amount, payerId, splitType, splitDetails, frequency, nextDueDate, createdAt, synced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [id, groupId, description, amount, payerId, splitType, JSON.stringify(splitDetails), frequency, nextDueDate.toISOString(), createdAt, 0]
        );

        // 2. Add to Sync Queue
        localDB.runSync(
            'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
            ['CREATE', 'recurring_expenses', id, JSON.stringify({ ...expenseData, groupId, nextDueDate: nextDueDate.toISOString(), createdAt }), Date.now()]
        );

        // Log Activity
        await logActivity(groupId, `Set up recurring expense "${description}" (${frequency})`, 'EXPENSE', payerId);

        return id;
    } catch (error) {
        console.error("Error adding recurring expense locally: ", error);
        throw error;
    }
};

export const processRecurringExpenses = async () => {
    try {
        const now = new Date();
        const dueExpenses = localDB.getAllSync('SELECT * FROM recurring_expenses WHERE nextDueDate <= ?', [now.toISOString()]);

        for (const expense of dueExpenses) {
            console.log(`Processing recurring expense: ${expense.description}`);

            // 1. Create the actual expense
            const expenseData = {
                description: expense.description,
                amount: expense.amount,
                payerId: expense.payerId,
                splitType: expense.splitType,
                splitDetails: JSON.parse(expense.splitDetails),
            };
            await addExpense(expense.groupId, expenseData);

            // 2. Calculate NEW next due date
            let nextDueDate = new Date(expense.nextDueDate);
            if (expense.frequency === 'DAILY') nextDueDate.setDate(nextDueDate.getDate() + 1);
            if (expense.frequency === 'WEEKLY') nextDueDate.setDate(nextDueDate.getDate() + 7);
            if (expense.frequency === 'MONTHLY') nextDueDate.setMonth(nextDueDate.getMonth() + 1);

            // Ensure nextDueDate is in the future (in case app wasn't opened for a long time)
            while (nextDueDate <= now) {
                if (expense.frequency === 'DAILY') nextDueDate.setDate(nextDueDate.getDate() + 1);
                if (expense.frequency === 'WEEKLY') nextDueDate.setDate(nextDueDate.getDate() + 7);
                if (expense.frequency === 'MONTHLY') nextDueDate.setMonth(nextDueDate.getMonth() + 1);
            }

            // 3. Update the recurring expense record
            localDB.runSync('UPDATE recurring_expenses SET nextDueDate = ? WHERE id = ?', [nextDueDate.toISOString(), expense.id]);

            // 4. Sync the update
            localDB.runSync(
                'INSERT INTO sync_queue (action, collection, docId, data, timestamp) VALUES (?, ?, ?, ?, ?)',
                ['UPDATE', 'recurring_expenses', expense.id, JSON.stringify({ nextDueDate: nextDueDate.toISOString() }), Date.now()]
            );
        }
    } catch (error) {
        console.error("Error processing recurring expenses: ", error);
    }
};
