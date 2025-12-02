import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, TouchableWithoutFeedback } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from './ThemeToggle';

export default function MenuModal({ visible, onClose, onReset, onLogout, onProfile }) {
    const { colors } = useTheme();

    return (
        <Modal
            transparent={true}
            visible={visible}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback>
                        <View style={[styles.menuContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>

                            {/* Menu Header */}
                            <Text style={[styles.menuTitle, { color: colors.textPrimary }]}>Menu</Text>
                            <View style={[styles.divider, { backgroundColor: colors.border }]} />

                            {/* Profile */}
                            <TouchableOpacity style={styles.menuItem} onPress={() => { onClose(); onProfile(); }}>
                                <Text style={[styles.menuText, { color: colors.textPrimary }]}>Profile</Text>
                                <Text style={styles.icon}>👤</Text>
                            </TouchableOpacity>

                            {/* Theme Toggle */}
                            <View style={styles.menuItem}>
                                <Text style={[styles.menuText, { color: colors.textPrimary }]}>Theme</Text>
                                <ThemeToggle />
                            </View>

                            {/* Reset Data */}
                            <TouchableOpacity style={styles.menuItem} onPress={() => { onClose(); onReset(); }}>
                                <Text style={[styles.menuText, { color: colors.textPrimary }]}>Reset Data</Text>
                                <Text style={styles.icon}>🗑️</Text>
                            </TouchableOpacity>

                            {/* Logout */}
                            <TouchableOpacity style={[styles.menuItem, styles.logoutItem]} onPress={() => { onClose(); onLogout(); }}>
                                <Text style={[styles.menuText, { color: '#FF3B30' }]}>Logout</Text>
                                <Text style={styles.icon}>🚪</Text>
                            </TouchableOpacity>

                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
        paddingTop: 60,
        paddingRight: 20,
    },
    menuContainer: {
        width: 200,
        borderRadius: 12,
        padding: 15,
        borderWidth: 1,
        elevation: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 5,
    },
    menuTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10,
        textAlign: 'center',
    },
    divider: {
        height: 1,
        marginBottom: 10,
    },
    menuItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
    },
    menuText: {
        fontSize: 16,
        fontWeight: '500',
    },
    icon: {
        fontSize: 20,
    },
    logoutItem: {
        marginTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#eee',
        paddingTop: 15,
    },
});
