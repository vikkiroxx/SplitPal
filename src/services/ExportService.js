import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';

export const exportGroupExpenses = async (groupName, expenses, members = []) => {
    try {
        if (!expenses || expenses.length === 0) {
            Alert.alert('No Data', 'There are no expenses to export.');
            return;
        }

        // Helper to get name from ID
        const getName = (id) => {
            const member = members.find(m => m.id === id);
            return member ? (member.displayName || member.email) : 'Unknown';
        };

        // 1. Create CSV Header
        let csv = 'Date,Description,Amount,Payer,Split Type,Split Details\n';

        // 2. Add Rows
        expenses.forEach(expense => {
            // Format Date: YYYY-MM-DD
            const dateObj = new Date(expense.createdAt);
            const date = dateObj.toISOString().split('T')[0];

            // Escape commas in description
            const description = `"${expense.description.replace(/"/g, '""')}"`;

            const amount = expense.amount;

            // Resolve Payer Name
            const payer = `"${getName(expense.payerId)}"`;

            const splitType = expense.splitType;

            // Format Split Details
            let splitDetailsStr = "";
            try {
                const details = typeof expense.splitDetails === 'string'
                    ? JSON.parse(expense.splitDetails)
                    : expense.splitDetails;

                const parts = Object.entries(details).map(([userId, val]) => {
                    return `${getName(userId)}: ${Number(val).toFixed(2)}`;
                });
                splitDetailsStr = `"${parts.join('; ')}"`;
            } catch (e) {
                splitDetailsStr = `"${JSON.stringify(expense.splitDetails).replace(/"/g, '""')}"`;
            }

            csv += `${date},${description},${amount},${payer},${splitType},${splitDetailsStr}\n`;
        });

        // 3. Create File Path
        // Sanitize group name for filename
        const safeName = groupName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        const fileName = `${safeName}_expenses.csv`;
        const filePath = `${FileSystem.documentDirectory}${fileName}`;

        // 4. Write to File
        await FileSystem.writeAsStringAsync(filePath, csv, {
            encoding: 'utf8',
        });

        // 5. Share File
        if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(filePath, {
                mimeType: 'text/csv',
                dialogTitle: `Export ${groupName} Expenses`,
            });
        } else {
            Alert.alert('Error', 'Sharing is not available on this device');
        }

    } catch (error) {
        console.error("Error exporting CSV:", error);
        Alert.alert('Error', 'Failed to export expenses');
    }
};
