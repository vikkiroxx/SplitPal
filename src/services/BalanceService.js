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
