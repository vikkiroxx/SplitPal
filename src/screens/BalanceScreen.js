import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { calculateBalances } from '../services/BalanceService';
import { getGroupExpenses } from '../services/ExpenseService';
import { getGroupMembers } from '../services/GroupService';
import { useTheme } from '../context/ThemeContext';

import ScreenWrapper from '../components/ScreenWrapper';

export default function BalanceScreen({ route }) {
    const { groupId, groupName } = route.params;
    const [balances, setBalances] = useState([]);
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
        } catch (error) {
            console.error("Error loading balances:", error);
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item }) => {
        const isPositive = item.amount > 0;
        const isZero = Math.abs(item.amount) < 0.01; // Handle floating point errors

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
                <Text style={[styles.header, { color: colors.primary }]}>Balances for {groupName}</Text>
                <FlatList
                    data={balances}
                    keyExtractor={item => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.list}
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
    header: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 16,
        textAlign: 'center',
    },
    list: {
        paddingBottom: 20,
    },
    card: {
        padding: 16,
        borderRadius: 8,
        marginBottom: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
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
    },
    amountContainer: {
        alignItems: 'flex-end',
    },
    status: {
        fontSize: 12,
        fontWeight: '600',
    },
    amount: {
        fontSize: 16,
        fontWeight: 'bold',
    },
});
