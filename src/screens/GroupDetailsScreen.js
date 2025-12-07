import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Modal, TouchableWithoutFeedback, Alert } from 'react-native';
import { getGroupExpenses, deleteExpense } from '../services/ExpenseService';
import { useIsFocused } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import ScreenWrapper from '../components/ScreenWrapper';
import { exportGroupExpenses } from '../services/ExportService';
import { getGroupMembers } from '../services/GroupService';

import MembersListModal from '../components/MembersListModal';

export default function GroupDetailsScreen({ route, navigation }) {
    const { groupId, groupName } = route.params;
    const [expenses, setExpenses] = useState([]);
    const [members, setMembers] = useState([]);
    const [menuVisible, setMenuVisible] = useState(false);
    const [membersModalVisible, setMembersModalVisible] = useState(false);
    const isFocused = useIsFocused();
    const { colors } = useTheme();

    useEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <TouchableOpacity onPress={() => setMenuVisible(true)} style={{ marginRight: 10, padding: 5 }}>
                    <Text style={{ fontSize: 30, color: colors.primary, fontWeight: 'bold' }}>☰</Text>
                </TouchableOpacity>
            ),
        });
    }, [navigation, colors]);

    useEffect(() => {
        if (isFocused) {
            loadExpenses();
            loadMembers();
        }
    }, [isFocused]);

    const loadExpenses = async () => {
        try {
            const groupExpenses = await getGroupExpenses(groupId);
            setExpenses(groupExpenses);
        } catch (error) {
            console.error(error);
        }
    };

    const loadMembers = async () => {
        try {
            const groupMembers = await getGroupMembers(groupId);
            setMembers(groupMembers);
        } catch (error) {
            console.error(error);
        }
    };

    const handleLongPress = (expense) => {
        Alert.alert(
            "Manage Expense",
            "What would you like to do?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Edit",
                    onPress: () => navigation.navigate('AddExpense', { groupId, expenseToEdit: expense })
                },
                {
                    text: "Delete",
                    style: 'destructive',
                    onPress: () => confirmDelete(expense)
                }
            ]
        );
    };

    const confirmDelete = (expense) => {
        Alert.alert(
            "Delete Expense",
            "Are you sure you want to delete this expense?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteExpense(expense.id, groupId);
                            loadExpenses(); // Refresh list
                        } catch (error) {
                            Alert.alert("Error", "Failed to delete expense");
                        }
                    }
                }
            ]
        );
    };

    const renderExpense = ({ item }) => {
        const isSettlement = item.description === 'Settlement';
        const itemStyle = [
            styles.expenseItem,
            {
                backgroundColor: colors.surface,
                borderColor: isSettlement ? '#4CAF50' : colors.secondary,
                borderWidth: isSettlement ? 2 : 1
            }
        ];

        return (
            <TouchableOpacity
                style={itemStyle}
                onPress={() => navigation.navigate('ExpenseDetails', { expense: item })}
                onLongPress={() => handleLongPress(item)}
                delayLongPress={500}
            >
                <View style={styles.expenseLeft}>
                    <Text style={[styles.expenseDesc, { color: colors.textPrimary }]}>
                        {isSettlement ? '✅ Settlement' : item.description}
                    </Text>
                    <Text style={[styles.expenseDate, { color: colors.textSecondary }]}>{new Date(item.createdAt).toLocaleDateString()}</Text>
                </View>
                <Text style={[styles.expenseAmount, { color: isSettlement ? '#2E7D32' : colors.primary }]}>
                    ₹{item.amount.toFixed(2)}
                </Text>
            </TouchableOpacity>
        );
    };

    const handleMenuOption = async (option) => {
        setMenuVisible(false);
        if (option === 'Export') {
            await exportGroupExpenses(groupName, expenses, members);
        } else if (option === 'ViewMembers') {
            setMembersModalVisible(true);
        } else {
            navigation.navigate(option, { groupId, groupName });
        }
    };

    return (
        <ScreenWrapper>
            <FlatList
                style={{ flex: 1 }}
                data={expenses}
                renderItem={renderExpense}
                keyExtractor={item => item.id}
                ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.textSecondary }]}>No expenses yet. Tap + to add one!</Text>}
                contentContainerStyle={styles.listContent}
            />

            {/* Floating Action Button */}
            <TouchableOpacity
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate('AddExpense', { groupId })}
            >
                <Text style={[styles.fabText, { color: colors.white }]}>+</Text>
            </TouchableOpacity>

            {/* Menu Modal */}
            <Modal
                visible={menuVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setMenuVisible(false)}
            >
                <TouchableWithoutFeedback onPress={() => setMenuVisible(false)}>
                    <View style={styles.modalOverlay}>
                        <View style={[styles.menuContainer, { backgroundColor: colors.surface }]}>
                            <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuOption('ViewMembers')}>
                                <Text style={[styles.menuText, { color: colors.textPrimary }]}>👥  Members ({members.length})</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuOption('AddMember')}>
                                <Text style={[styles.menuText, { color: colors.textPrimary }]}>➕  Add Member</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuOption('Balance')}>
                                <Text style={[styles.menuText, { color: colors.textPrimary }]}>⚖️  Balances</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuOption('ActivityFeed')}>
                                <Text style={[styles.menuText, { color: colors.textPrimary }]}>📊  Activity Feed</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuOption('Analytics')}>
                                <Text style={[styles.menuText, { color: colors.textPrimary }]}>🥧  Analytics</Text>
                            </TouchableOpacity>
                            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 5 }} />
                            <TouchableOpacity style={styles.menuItem} onPress={() => handleMenuOption('Export')}>
                                <Text style={[styles.menuText, { color: colors.textPrimary }]}>📄  Export CSV</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>

            <MembersListModal
                visible={membersModalVisible}
                onClose={() => setMembersModalVisible(false)}
                members={members}
            />
        </ScreenWrapper>
    );
}

const styles = StyleSheet.create({
    listContent: {
        padding: 16,
        paddingBottom: 100, // Space for FAB
    },
    expenseItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        marginBottom: 12,
        borderRadius: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 1.41,
        borderWidth: 1,
    },
    expenseLeft: {
        flex: 1,
    },
    expenseDesc: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    expenseDate: {
        fontSize: 12,
    },
    expenseAmount: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 60,
        fontSize: 16,
    },
    fab: {
        position: 'absolute',
        bottom: 24,
        right: 24,
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 4.65,
    },
    fabText: {
        fontSize: 32,
        lineHeight: 34, // Adjust for vertical centering
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
    },
    menuContainer: {
        borderRadius: 8,
        padding: 8,
        marginTop: 50, // Adjust based on header height
        marginRight: 10,
        minWidth: 180,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    menuItem: {
        paddingVertical: 12,
        paddingHorizontal: 16,
    },
    menuText: {
        fontSize: 16,
        fontWeight: '500',
    },
});
