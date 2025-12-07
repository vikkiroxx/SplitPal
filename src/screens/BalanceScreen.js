import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, Alert, LayoutAnimation, Platform, UIManager, Share } from 'react-native';
import { calculateBalances, calculateSimplifiedDebts } from '../services/BalanceService';
import { getGroupExpenses, addExpense } from '../services/ExpenseService';
import { getGroupMembers } from '../services/GroupService';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { getUserPushToken } from '../services/UserService';
import { sendPushNotification } from '../services/NotificationService';

import ScreenWrapper from '../components/ScreenWrapper';
import SettleDebtModal from '../components/SettleDebtModal';

if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

export default function BalanceScreen({ route }) {
    const { groupId, groupName } = route.params;
    const { user } = useAuth();
    const [balances, setBalances] = useState([]);
    const [simplifiedDebts, setSimplifiedDebts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [settleModalVisible, setSettleModalVisible] = useState(false);
    const [selectedDebt, setSelectedDebt] = useState(null);
    const [settling, setSettling] = useState(false);
    const [expandedUser, setExpandedUser] = useState(null);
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

    const handleSettlePress = (debt) => {
        setSelectedDebt(debt);
        setSettleModalVisible(true);
    };

    const handleSettleConfirm = async (amount) => {
        if (!selectedDebt) return;

        setSettling(true);
        try {
            const expenseData = {
                description: "Settlement",
                amount: amount, // Use the custom amount
                payerId: selectedDebt.fromId,
                splitType: 'exact',
                splitDetails: {
                    [selectedDebt.toId]: amount
                }
            };

            await addExpense(groupId, expenseData);

            setSettleModalVisible(false);
            setSelectedDebt(null);
            loadData(); // Refresh balances
            Alert.alert("Success", "Settlement recorded successfully!");
        } catch (error) {
            console.error("Error settling debt:", error);
            Alert.alert("Error", "Failed to record settlement.");
        } finally {
            setSettling(false);
        }
    };

    const handleRemindPress = async (debt) => {
        const debtorName = debt.from; // The person who owes money
        const amount = debt.amount.toFixed(2);
        const debtorId = debt.fromId;

        Alert.alert(
            "Send Reminder",
            `Remind ${debtorName} to pay ₹${amount}?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Send",
                    onPress: async () => {
                        try {
                            // 1. Try Push Notification
                            const token = await getUserPushToken(debtorId);
                            if (token) {
                                await sendPushNotification(
                                    token,
                                    "Payment Reminder 💸",
                                    `${user.displayName || 'A friend'} reminded you to pay ₹${amount} in ${groupName}.`,
                                    { groupId: groupId }
                                );
                                Alert.alert("Sent", `Notification sent to ${debtorName}!`);
                            } else {
                                // 2. Fallback to Share (WhatsApp/SMS)
                                const message = `Hey ${debtorName}, just a reminder that you owe me ₹${amount} in SplitPal for "${groupName}". Please settle up when you can! 💸`;
                                Share.share({
                                    message: message,
                                });
                            }
                        } catch (error) {
                            console.error("Error sending reminder:", error);
                            Alert.alert("Error", "Could not send reminder.");
                        }
                    }
                }
            ]
        );
    };

    const toggleExpand = (userId) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedUser(expandedUser === userId ? null : userId);
    };

    const renderUserItem = ({ item }) => {
        const isPositive = item.amount > 0.01;
        const isNegative = item.amount < -0.01;
        const isZero = !isPositive && !isNegative;

        let statusText = "Settled up";
        let statusColor = colors.textSecondary;
        let amountText = "";

        if (isPositive) {
            statusText = "gets back";
            statusColor = "#4CAF50"; // Green
            amountText = `₹${item.amount.toFixed(2)}`;
        } else if (isNegative) {
            statusText = "owes";
            statusColor = colors.error; // Red
            amountText = `₹${Math.abs(item.amount).toFixed(2)}`;
        }

        const isExpanded = expandedUser === item.id;

        // Find debts involving this user
        const userDebts = simplifiedDebts.filter(d => d.fromId === item.id || d.toId === item.id);

        return (
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
                <TouchableOpacity
                    style={styles.cardHeader}
                    onPress={() => toggleExpand(item.id)}
                    activeOpacity={0.7}
                >
                    <View style={styles.userInfo}>
                        {/* Avatar Placeholder */}
                        <View style={[styles.avatar, { backgroundColor: colors.secondary }]}>
                            <Text style={{ fontSize: 18, color: colors.textPrimary }}>
                                {item.name ? item.name.charAt(0).toUpperCase() : '?'}
                            </Text>
                        </View>
                        <View>
                            <Text style={[styles.name, { color: colors.textPrimary }]}>{item.name}</Text>
                            {!isZero && (
                                <Text style={[styles.statusText, { color: statusColor }]}>
                                    {statusText} <Text style={{ fontWeight: 'bold' }}>{amountText}</Text> in total
                                </Text>
                            )}
                            {isZero && <Text style={[styles.statusText, { color: colors.textSecondary }]}>Settled up</Text>}
                        </View>
                    </View>
                    <Text style={{ fontSize: 20, color: colors.textSecondary }}>
                        {isExpanded ? '▲' : '▼'}
                    </Text>
                </TouchableOpacity>

                {isExpanded && userDebts.length > 0 && (
                    <View style={styles.detailsContainer}>
                        {userDebts.map((debt, index) => {
                            const isOwing = debt.fromId === item.id;
                            const otherPartyName = isOwing ? debt.to : debt.from;

                            return (
                                <View key={index} style={[styles.debtRow, { borderTopColor: colors.border }]}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[styles.debtText, { color: colors.textPrimary }]}>
                                            {isOwing ? (
                                                <>Owes <Text style={{ fontWeight: 'bold' }}>{otherPartyName}</Text></>
                                            ) : (
                                                <>Owed by <Text style={{ fontWeight: 'bold' }}>{otherPartyName}</Text></>
                                            )}
                                        </Text>
                                        <Text style={[styles.debtAmount, { color: isOwing ? colors.error : '#4CAF50' }]}>
                                            ₹{debt.amount.toFixed(2)}
                                        </Text>
                                    </View>

                                    {/* Only show actions if the user owes money (or if we want to allow reminding) */}
                                    <View style={styles.actionButtons}>
                                        {isOwing && (
                                            <TouchableOpacity
                                                style={[styles.actionButton, { borderColor: '#4CAF50' }]}
                                                onPress={() => handleSettlePress(debt)}
                                            >
                                                <Text style={{ color: '#4CAF50', fontWeight: 'bold', fontSize: 12 }}>Settle up</Text>
                                            </TouchableOpacity>
                                        )}
                                        {!isOwing && (
                                            <TouchableOpacity
                                                style={[styles.actionButton, { borderColor: colors.secondary }]}
                                                onPress={() => handleRemindPress(debt)}
                                            >
                                                <Text style={{ color: colors.textSecondary, fontWeight: 'bold', fontSize: 12 }}>Remind</Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                )}

                {isExpanded && userDebts.length === 0 && !isZero && (
                    <View style={styles.detailsContainer}>
                        <Text style={{ color: colors.textSecondary, fontStyle: 'italic', padding: 10 }}>
                            No direct debts found. (Complex split)
                        </Text>
                    </View>
                )}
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
                <View style={styles.headerContainer}>
                    <Text style={[styles.header, { color: colors.primary }]}>Balances</Text>
                </View>

                <FlatList
                    data={balances}
                    keyExtractor={(item) => item.id}
                    renderItem={renderUserItem}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No balances yet.</Text>
                    }
                />

                <SettleDebtModal
                    visible={settleModalVisible}
                    onClose={() => setSettleModalVisible(false)}
                    onSettle={handleSettleConfirm}
                    debtor={{ name: selectedDebt?.from }}
                    creditor={{ name: selectedDebt?.to }}
                    amount={selectedDebt?.amount}
                    loading={settling}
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
        marginBottom: 20,
    },
    header: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    list: {
        paddingBottom: 20,
    },
    card: {
        borderRadius: 12,
        marginBottom: 12,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 1.41,
        overflow: 'hidden',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    name: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    statusText: {
        fontSize: 13,
        marginTop: 2,
    },
    detailsContainer: {
        paddingHorizontal: 16,
        paddingBottom: 16,
    },
    debtRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderTopWidth: 1,
    },
    debtText: {
        fontSize: 14,
        marginBottom: 4,
    },
    debtAmount: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    actionButtons: {
        flexDirection: 'row',
    },
    actionButton: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 16,
        borderWidth: 1,
        marginLeft: 8,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
    }
});
