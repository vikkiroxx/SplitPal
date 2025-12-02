import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Switch } from 'react-native';
import { calculateBalances, calculateSimplifiedDebts } from '../services/BalanceService';
import { getGroupExpenses } from '../services/ExpenseService';
import { getGroupMembers } from '../services/GroupService';
import { useTheme } from '../context/ThemeContext';

import ScreenWrapper from '../components/ScreenWrapper';

export default function BalanceScreen({ route }) {
    const { groupId, groupName } = route.params;
    const [balances, setBalances] = useState([]);
    const [simplifiedDebts, setSimplifiedDebts] = useState([]);
    const [isSimplified, setIsSimplified] = useState(false);
    const [loading, setLoading] = useState(true);
    const { colors } = useTheme();

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const expenses = await getGroupExpenses(groupId);
            const members = await getGroupMembers(groupId);
            const calculatedBalances = calculateBalances(expenses, members);
            setBalances(calculatedBalances);

            const simplified = calculateSimplifiedDebts(calculatedBalances);
            setSimplifiedDebts(simplified);
        } catch (error) {
            console.error("Error loading balances:", error);
        } finally {
            setLoading(false);
        }
    };

    const renderBalanceItem = ({ item }) => {
        const isPositive = item.amount > 0;
        const isZero = Math.abs(item.amount) < 0.01;

        let statusText = "Settled up";
        let statusColor = colors.textSecondary;
        let amountText = "";

        if (!isZero) {
            if (isPositive) {
                statusText = "Gets back";
                statusColor = "#4CAF50"; // Green
                amountText = `₹${item.amount.toFixed(2)}`;
            } else {
                statusText = "Owes";
                statusColor = colors.error; // Red
                amountText = `₹${Math.abs(item.amount).toFixed(2)}`;
            }
        }

        return (
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
                <View>
                    <Text style={[styles.name, { color: colors.textPrimary }]}>{item.name}</Text>
                    <Text style={[styles.email, { color: colors.textSecondary }]}>{item.email}</Text>
                </View>
                <View style={styles.amountContainer}>
                    <Text style={[styles.status, { color: statusColor }]}>{statusText}</Text>
                    {!isZero && <Text style={[styles.amount, { color: statusColor }]}>{amountText}</Text>}
                </View>
            </View>
        );
    };

    const renderSimplifiedItem = ({ item }) => (
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <View style={styles.simplifiedContainer}>
                <Text style={[styles.simplifiedText, { color: colors.textPrimary }]}>
                    <Text style={{ fontWeight: 'bold' }}>{item.from}</Text>
                    <Text> pays </Text>
                    <Text style={{ fontWeight: 'bold' }}>{item.to}</Text>
                </Text>
                <Text style={[styles.amount, { color: colors.primary }]}>₹{item.amount.toFixed(2)}</Text>
            </View>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <ScreenWrapper>
            <View style={styles.container}>
                <View style={styles.headerContainer}>
                    <Text style={[styles.header, { color: colors.primary }]}>
                        {isSimplified ? 'Simplified Debts' : 'Balances'}
                    </Text>
                    <View style={styles.toggleContainer}>
                        <Text style={[styles.toggleLabel, { color: colors.textSecondary }]}>Simplify</Text>
                        <Switch
                            value={isSimplified}
                            onValueChange={setIsSimplified}
                            trackColor={{ false: "#767577", true: colors.primary }}
                            thumbColor={isSimplified ? "#f4f3f4" : "#f4f3f4"}
                        />
                    </View>
                </View>

                <FlatList
                    data={isSimplified ? simplifiedDebts : balances}
                    keyExtractor={(item, index) => index.toString()}
                    renderItem={isSimplified ? renderSimplifiedItem : renderBalanceItem}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                            {isSimplified ? "No debts to simplify!" : "No balances yet."}
                        </Text>
                    }
                />
            </View>
        </ScreenWrapper>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    header: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    toggleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    toggleLabel: {
        marginRight: 8,
        fontSize: 14,
    },
    list: {
        paddingBottom: 20,
    },
    card: {
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 1.41,
    },
    name: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    email: {
        fontSize: 12,
        marginTop: 2,
    },
    amountContainer: {
        alignItems: 'flex-end',
        position: 'absolute',
        right: 16,
        top: 16,
    },
    status: {
        fontSize: 12,
        fontWeight: '600',
        marginBottom: 4,
    },
    amount: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    simplifiedContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    simplifiedText: {
        fontSize: 16,
        flex: 1,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
    }
});
