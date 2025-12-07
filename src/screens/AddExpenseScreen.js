import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, ScrollView, Switch, TouchableOpacity } from 'react-native';
import { addExpense, updateExpense } from '../services/ExpenseService';
import { addRecurringExpense } from '../services/RecurringExpenseService';
import { getGroupMembers } from '../services/GroupService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import ScreenWrapper from '../components/ScreenWrapper';

const CATEGORIES = [
    { id: 'General', icon: '🧾' },
    { id: 'Food', icon: '🍔' },
    { id: 'Transport', icon: '🚕' },
    { id: 'Shopping', icon: '🛍️' },
    { id: 'Entertainment', icon: '🎬' },
    { id: 'Rent', icon: '🏠' },
    { id: 'Utilities', icon: '💡' },
    { id: 'Travel', icon: '✈️' },
    { id: 'Health', icon: '💊' },
];

export default function AddExpenseScreen({ route, navigation }) {
    const { groupId, expenseToEdit, friend } = route.params || {}; // Support friend param
    const { user } = useAuth();
    const { colors } = useTheme();
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [splitType, setSplitType] = useState('equal'); // 'equal' or 'custom'
    const [members, setMembers] = useState([]);
    const [customSplits, setCustomSplits] = useState({});
    const [loading, setLoading] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState('General');

    // Recurring State
    const [isRecurring, setIsRecurring] = useState(false);
    const [frequency, setFrequency] = useState('MONTHLY'); // 'DAILY', 'WEEKLY', 'MONTHLY'

    useEffect(() => {
        loadMembers();
    }, []);

    useEffect(() => {
        if (expenseToEdit && members.length > 0) {
            setDescription(expenseToEdit.description);
            setAmount(expenseToEdit.amount.toString());
            setSplitType(expenseToEdit.splitType);
            setSelectedCategory(expenseToEdit.category || 'General');

            const details = typeof expenseToEdit.splitDetails === 'string'
                ? JSON.parse(expenseToEdit.splitDetails)
                : expenseToEdit.splitDetails;

            // Convert numbers to strings for inputs
            const stringSplits = {};
            Object.keys(details).forEach(key => {
                stringSplits[key] = details[key].toString();
            });
            setCustomSplits(stringSplits);

            navigation.setOptions({ title: 'Edit Expense' });
        }
    }, [expenseToEdit, members]);

    const loadMembers = async () => {
        try {
            let groupMembers = [];
            if (friend) {
                // Direct expense with a friend
                groupMembers = [
                    { ...user, id: user.uid }, // Current user
                    { ...friend, id: friend.friendId } // Friend
                ];
            } else if (groupId) {
                groupMembers = await getGroupMembers(groupId);
            }

            setMembers(groupMembers);
            // Initialize custom splits
            const initialSplits = {};
            groupMembers.forEach(m => initialSplits[m.id] = '');
            setCustomSplits(initialSplits);
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Failed to load members');
        }
    };

    const handleCustomSplitChange = (memberId, value) => {
        setCustomSplits(prev => ({ ...prev, [memberId]: value }));
    };

    const handleSave = async () => {
        if (!description.trim() || !amount.trim()) {
            Alert.alert('Error', 'Please enter description and amount');
            return;
        }

        const totalAmount = parseFloat(amount);
        let finalSplitDetails = {};

        if (splitType === 'equal') {
            const splitAmount = totalAmount / members.length;
            members.forEach(m => {
                finalSplitDetails[m.id] = splitAmount;
            });
        } else {
            let currentTotal = 0;
            for (const member of members) {
                const val = parseFloat(customSplits[member.id] || 0);
                currentTotal += val;
                finalSplitDetails[member.id] = val;
            }

            if (Math.abs(currentTotal - totalAmount) > 0.01) {
                Alert.alert('Error', `Split amounts (₹${currentTotal}) do not match total (₹${totalAmount})`);
                return;
            }
        }

        setLoading(true);
        try {
            const expenseData = {
                description,
                amount: totalAmount,
                payerId: expenseToEdit ? expenseToEdit.payerId : user.uid, // Keep original payer if editing
                splitType,
                splitDetails: finalSplitDetails,
                category: selectedCategory,
            };

            if (isRecurring && !expenseToEdit) {
                // Add as recurring expense
                await addRecurringExpense(groupId, { ...expenseData, frequency });

                // ALSO add the first instance immediately
                await addExpense(groupId, expenseData);

                Alert.alert("Success", "Recurring expense set up & first entry added!");
            } else {
                // Normal flow
                if (expenseToEdit) {
                    await updateExpense(expenseToEdit.id, groupId, expenseData);
                } else {
                    await addExpense(groupId, expenseData);
                }
            }

            setLoading(false);
            if (expenseToEdit) {
                navigation.navigate('GroupDetails', { groupId, groupName: 'Group' });
            } else {
                navigation.goBack();
            }
        } catch (error) {
            setLoading(false);
            Alert.alert('Error', 'Failed to save expense');
        }
    };

    return (
        <ScreenWrapper>
            <ScrollView style={styles.container}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Description</Text>
                <TextInput
                    style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.textPrimary }]}
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Dinner, Taxi, etc."
                    placeholderTextColor={colors.placeholder}
                />
                <Text style={[styles.label, { color: colors.textPrimary }]}>Amount (₹)</Text>
                <TextInput
                    style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.textPrimary }]}
                    value={amount}
                    onChangeText={setAmount}
                    placeholder="0.00"
                    placeholderTextColor={colors.placeholder}
                    keyboardType="numeric"
                />

                <Text style={[styles.label, { color: colors.textPrimary }]}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesContainer}>
                    {CATEGORIES.map(cat => (
                        <TouchableOpacity
                            key={cat.id}
                            style={[
                                styles.categoryChip,
                                { borderColor: colors.border, backgroundColor: selectedCategory === cat.id ? colors.primary : colors.surface }
                            ]}
                            onPress={() => setSelectedCategory(cat.id)}
                        >
                            <Text style={{ fontSize: 18, marginRight: 5 }}>{cat.icon}</Text>
                            <Text style={{
                                color: selectedCategory === cat.id ? colors.white : colors.textPrimary,
                                fontWeight: selectedCategory === cat.id ? 'bold' : 'normal'
                            }}>
                                {cat.id}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                <View style={styles.splitTypeContainer}>
                    <Text style={[styles.label, { color: colors.textPrimary }]}>Split Type: {splitType === 'equal' ? 'Equal' : 'Custom'}</Text>
                    <Switch
                        value={splitType === 'custom'}
                        onValueChange={(val) => setSplitType(val ? 'custom' : 'equal')}
                        trackColor={{ false: colors.border, true: colors.secondary }}
                        thumbColor={splitType === 'custom' ? colors.primary : '#f4f3f4'}
                    />
                </View>

                {/* Recurring Option - Only show for new expenses */}
                {!expenseToEdit && (
                    <View style={[styles.recurringContainer, { borderColor: colors.border }]}>
                        <View style={styles.row}>
                            <Text style={[styles.label, { color: colors.textPrimary }]}>Recurring Expense?</Text>
                            <Switch
                                value={isRecurring}
                                onValueChange={setIsRecurring}
                                trackColor={{ false: colors.border, true: colors.secondary }}
                                thumbColor={isRecurring ? colors.primary : '#f4f3f4'}
                            />
                        </View>

                        {isRecurring && (
                            <View style={styles.frequencyContainer}>
                                <TouchableOpacity
                                    style={[styles.freqOption, { borderColor: colors.primary }, frequency === 'DAILY' && { backgroundColor: colors.primary }]}
                                    onPress={() => setFrequency('DAILY')}
                                >
                                    <Text style={[styles.freqText, { color: colors.primary }, frequency === 'DAILY' && { color: colors.white }]}>Daily</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.freqOption, { borderColor: colors.primary }, frequency === 'WEEKLY' && { backgroundColor: colors.primary }]}
                                    onPress={() => setFrequency('WEEKLY')}
                                >
                                    <Text style={[styles.freqText, { color: colors.primary }, frequency === 'WEEKLY' && { color: colors.white }]}>Weekly</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.freqOption, { borderColor: colors.primary }, frequency === 'MONTHLY' && { backgroundColor: colors.primary }]}
                                    onPress={() => setFrequency('MONTHLY')}
                                >
                                    <Text style={[styles.freqText, { color: colors.primary }, frequency === 'MONTHLY' && { color: colors.white }]}>Monthly</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                )}

                {splitType === 'custom' && (
                    <View style={styles.membersContainer}>
                        <Text style={[styles.subHeader, { color: colors.textSecondary }]}>Enter amounts for each member:</Text>
                        {members.map(member => (
                            <View key={member.id} style={styles.memberRow}>
                                <Text style={[styles.memberName, { color: colors.textPrimary }]}>{member.displayName || member.name || member.email || 'Unknown'}</Text>
                                <TextInput
                                    style={[styles.splitInput, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.textPrimary }]}
                                    value={customSplits[member.id]}
                                    onChangeText={(val) => handleCustomSplitChange(member.id, val)}
                                    placeholder="0.00"
                                    placeholderTextColor={colors.placeholder}
                                    keyboardType="numeric"
                                />
                            </View>
                        ))}
                    </View>
                )}

                <TouchableOpacity style={[styles.button, { backgroundColor: colors.primary }]} onPress={handleSave} disabled={loading}>
                    <Text style={[styles.buttonText, { color: colors.white }]}>{loading ? 'Saving...' : (expenseToEdit ? 'Update Expense' : 'Save Expense')}</Text>
                </TouchableOpacity>
            </ScrollView>
        </ScreenWrapper>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
    },
    label: {
        fontSize: 16,
        marginBottom: 10,
        fontWeight: 'bold',
    },
    input: {
        borderWidth: 1,
        padding: 12,
        marginBottom: 20,
        borderRadius: 8,
        fontSize: 16,
    },
    categoriesContainer: {
        flexDirection: 'row',
        marginBottom: 20,
    },
    categoryChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        borderWidth: 1,
        marginRight: 10,
    },
    splitTypeContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    recurringContainer: {
        marginBottom: 20,
        padding: 10,
        borderRadius: 8,
        borderWidth: 1,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    frequencyContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    freqOption: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 20,
        borderWidth: 1,
        backgroundColor: 'transparent',
    },
    freqText: {
        fontWeight: '600',
    },
    membersContainer: {
        marginBottom: 20,
    },
    subHeader: {
        fontSize: 14,
        marginBottom: 10,
    },
    memberRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    memberName: {
        flex: 1,
    },
    splitInput: {
        borderWidth: 1,
        padding: 8,
        width: 100,
        borderRadius: 5,
        textAlign: 'right',
    },
    button: {
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 30,
    },
    buttonText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
});
