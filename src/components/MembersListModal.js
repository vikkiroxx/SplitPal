import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, FlatList, TouchableWithoutFeedback } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function MembersListModal({ visible, onClose, members }) {
    const { colors } = useTheme();

    const renderMember = ({ item }) => (
        <View style={[styles.memberItem, { borderBottomColor: colors.border }]}>
            <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                <Text style={styles.avatarText}>
                    {(item.displayName || item.email || '?').charAt(0).toUpperCase()}
                </Text>
            </View>
            <View style={styles.memberInfo}>
                <Text style={[styles.memberName, { color: colors.textPrimary }]}>
                    {item.displayName || 'Unknown User'}
                </Text>
                <Text style={[styles.memberEmail, { color: colors.textSecondary }]}>
                    {item.email}
                </Text>
            </View>
        </View>
    );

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
                        <View style={[styles.modalContainer, { backgroundColor: colors.surface }]}>
                            <View style={styles.header}>
                                <Text style={[styles.title, { color: colors.textPrimary }]}>
                                    Group Members ({members.length})
                                </Text>
                                <TouchableOpacity onPress={onClose}>
                                    <Text style={[styles.closeButton, { color: colors.textSecondary }]}>✕</Text>
                                </TouchableOpacity>
                            </View>

                            <FlatList
                                data={members}
                                renderItem={renderMember}
                                keyExtractor={item => item.id}
                                contentContainerStyle={styles.listContent}
                                ListEmptyComponent={
                                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                                        No members found.
                                    </Text>
                                }
                            />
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
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContainer: {
        width: '85%',
        maxHeight: '60%',
        borderRadius: 16,
        padding: 20,
        elevation: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    closeButton: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    listContent: {
        paddingBottom: 10,
    },
    memberItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    avatarText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    memberInfo: {
        flex: 1,
    },
    memberName: {
        fontSize: 16,
        fontWeight: '600',
    },
    memberEmail: {
        fontSize: 14,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 20,
        fontStyle: 'italic',
    },
});
