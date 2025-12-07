export const calculateBalances = (expenses, members) => {
    const balances = {};

    // Initialize balances for all members
    members.forEach(member => {
        balances[member.id] = {
            id: member.id,
            name: member.name || member.email, // Fallback to email if name is missing
            email: member.email,
            amount: 0,
        };
    });

    expenses.forEach(expense => {
        const amount = parseFloat(expense.amount);
        const payerId = expense.payerId;
        const splitDetails = expense.splitDetails || {};

        // Payer gets back the full amount initially
        if (balances[payerId]) {
            balances[payerId].amount += amount;
        }

        // Subtract what each person owes
        Object.keys(splitDetails).forEach(memberId => {
            if (balances[memberId]) {
                balances[memberId].amount -= parseFloat(splitDetails[memberId]);
            }
        });
    });

    // Convert to array and sort
    return Object.values(balances).sort((a, b) => b.amount - a.amount);
};

export const calculateSimplifiedDebts = (balances) => {
    // 1. Separate into debtors and creditors
    let debtors = balances.filter(b => b.amount < -0.01).map(b => ({ ...b }));
    let creditors = balances.filter(b => b.amount > 0.01).map(b => ({ ...b }));

    // 2. Sort by magnitude (descending)
    debtors.sort((a, b) => a.amount - b.amount); // Ascending (most negative first)
    creditors.sort((a, b) => b.amount - a.amount); // Descending (most positive first)

    const transactions = [];
    let i = 0; // debtor index
    let j = 0; // creditor index

    while (i < debtors.length && j < creditors.length) {
        let debtor = debtors[i];
        let creditor = creditors[j];

        // The amount to settle is the minimum of what debtor owes and creditor is owed
        let amount = Math.min(Math.abs(debtor.amount), creditor.amount);

        // Round to 2 decimal places to avoid floating point issues
        amount = Math.round(amount * 100) / 100;

        if (amount > 0) {
            transactions.push({
                from: debtor.name,
                fromId: debtor.id,
                to: creditor.name,
                toId: creditor.id,
                amount: amount
            });
        }

        // Update remaining amounts
        debtor.amount += amount;
        creditor.amount -= amount;

        // Check if settled (using small epsilon for float comparison)
        if (Math.abs(debtor.amount) < 0.01) {
            i++;
        }
        if (creditor.amount < 0.01) {
            j++;
        }
    }

    return transactions;
};
