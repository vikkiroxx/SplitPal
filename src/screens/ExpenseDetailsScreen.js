import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { getGroupMembers } from '../services/GroupService';
import { useTheme } from '../context/ThemeContext';

import ScreenWrapper from '../components/ScreenWrapper';

export default function ExpenseDetailsScreen({ route }) {
    const { expense } = route.params;
    const { colors } = useTheme();
    const [memberNames, setMemberNames] = useState({});

    useEffect(() => {
        loadMemberNames();
    }, []);

    const loadMemberNames = async () => {
        try {
            const members = await getGroupMembers(expense.groupId);
            const names = {};
            members.forEach(m => {
                names[m.id] = m.name || m.email;
            });
            setMemberNames(names);
        } catch (error) {
            console.error("Error loading members:", error);
        }
    };

    const splitDetails = typeof expense.splitDetails === 'string'
        ? JSON.parse(expense.splitDetails)
        : expense.splitDetails || {};

    return (
        <ScreenWrapper>
            <ScrollView style={styles.scrollContainer}>
                <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.secondary }]}>
                    <Text style={[styles.description, { color: colors.textPrimary }]}>{expense.description}</Text>
                    <Text style={[styles.amount, { color: colors.primary }]}>₹{expense.amount.toFixed(2)}</Text>
                    <Text style={[styles.date, { color: colors.textSecondary }]}>{new Date(expense.createdAt).toLocaleDateString()}</Text>
                    <Text style={[styles.payer, { color: colors.textPrimary }]}>Paid by: {memberNames[expense.payerId] || 'Loading...'}</Text>
                </View>

                <Text style={[styles.sectionHeader, { color: colors.textPrimary }]}>Split Details</Text>
                <View style={[styles.splitList, { backgroundColor: colors.surface }]}>
                    {Object.entries(splitDetails).map(([memberId, amount]) => (
                        <View key={memberId} style={[styles.splitItem, { borderBottomColor: colors.border }]}>
                            <Text style={[styles.memberName, { color: colors.textPrimary }]}>{memberNames[memberId] || 'Loading...'}</Text>
                            <Text style={[styles.splitAmount, { color: colors.textPrimary }]}>₹{parseFloat(amount).toFixed(2)}</Text>
                        </View>
                    ))}
                </View>
            </ScrollView>
        </ScreenWrapper>
    );
}

const styles = StyleSheet.create({
    scrollContainer: {
        flex: 1,
        padding: 20,
    },
    container: {
        flex: 1,
    },
    headerCard: {
        padding: 20,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 24,
        elevation: 3,
        borderWidth: 1,
    },
    description: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    amount: {
        fontSize: 32,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    date: {
        fontSize: 14,
        marginBottom: 8,
    },
    payer: {
        fontSize: 16,
        fontWeight: '500',
    },
    sectionHeader: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 12,
        marginLeft: 4,
    },
    splitList: {
        borderRadius: 12,
        padding: 16,
        elevation: 2,
    },
    splitItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    memberName: {
        fontSize: 16,
    },
    splitAmount: {
        fontSize: 16,
        fontWeight: 'bold',
    },
});
