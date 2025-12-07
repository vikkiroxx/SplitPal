import React, { useState, useEffect } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, TextInput, Alert } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function SettleDebtModal({ visible, onClose, onSettle, debtor, creditor, amount, loading }) {
    const { colors } = useTheme();
    const [settleAmount, setSettleAmount] = useState('');

    useEffect(() => {
        if (visible && amount) {
            setSettleAmount(amount.toString());
        }
    }, [visible, amount]);

    const handleSettle = () => {
        const val = parseFloat(settleAmount);
        if (isNaN(val) || val <= 0) {
            Alert.alert("Invalid Amount", "Please enter a valid positive amount.");
            return;
        }
        if (val > amount + 0.01) { // Allow tiny float margin
            Alert.alert("Invalid Amount", `Amount cannot exceed the total debt of ₹${amount.toFixed(2)}`);
            return;
        }
        onSettle(val);
    };

    if (!visible) return null;

    return (
        <Modal
            transparent={true}
            visible={visible}
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={[styles.modalContainer, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.title, { color: colors.textPrimary }]}>Settle Up</Text>

                    <Text style={[styles.message, { color: colors.textSecondary }]}>
                        Record a payment from:
                    </Text>
                    <Text style={[styles.name, { color: colors.textPrimary }]}>{debtor?.name}</Text>

                    <Text style={[styles.message, { color: colors.textSecondary }]}>
                        To:
                    </Text>
                    <Text style={[styles.name, { color: colors.textPrimary }]}>{creditor?.name}</Text>

                    <View style={styles.inputContainer}>
                        <Text style={[styles.currencySymbol, { color: colors.primary }]}>₹</Text>
                        <TextInput
                            style={[styles.amountInput, { color: colors.primary, borderBottomColor: colors.primary }]}
                            value={settleAmount}
                            onChangeText={setSettleAmount}
                            keyboardType="numeric"
                            selectTextOnFocus
                        />
                    </View>

                    <View style={styles.buttonContainer}>
                        <TouchableOpacity
                            style={[styles.button, styles.cancelButton, { borderColor: colors.border }]}
                            onPress={onClose}
                            disabled={loading}
                        >
                            <Text style={[styles.buttonText, { color: colors.textPrimary }]}>Cancel</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.button, styles.settleButton, { backgroundColor: colors.primary }]}
                            onPress={handleSettle}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FFF" size="small" />
                            ) : (
                                <Text style={[styles.buttonText, { color: '#FFF' }]}>Settle</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContainer: {
        width: '100%',
        maxWidth: 340,
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
    },
    message: {
        fontSize: 14,
        marginBottom: 4,
    },
    name: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 20,
        marginBottom: 30,
    },
    currencySymbol: {
        fontSize: 32,
        fontWeight: 'bold',
        marginRight: 5,
    },
    amountInput: {
        fontSize: 32,
        fontWeight: 'bold',
        borderBottomWidth: 2,
        minWidth: 100,
        textAlign: 'center',
        paddingBottom: 5,
    },
    buttonContainer: {
        flexDirection: 'row',
        width: '100%',
        justifyContent: 'space-between',
    },
    button: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 8,
    },
    cancelButton: {
        borderWidth: 1,
        backgroundColor: 'transparent',
    },
    settleButton: {
        elevation: 2,
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '600',
    },
});
