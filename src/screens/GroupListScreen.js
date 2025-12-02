import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { getUserGroups, updateGroup, deleteGroup } from '../services/GroupService';
import { useAuth } from '../context/AuthContext';
import { useIsFocused } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { clearAllTestingData } from '../services/CleanupService';
import ScreenWrapper from '../components/ScreenWrapper';
import RenameModal from '../components/RenameModal';
import MenuModal from '../components/MenuModal';

export default function GroupListScreen({ navigation }) {
    const [groups, setGroups] = useState([]);
    const [renameModalVisible, setRenameModalVisible] = useState(false);
    const [menuVisible, setMenuVisible] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const { user, logout, deleteAccount } = useAuth();
    const isFocused = useIsFocused();
    const { colors } = useTheme();

    useEffect(() => {
        if (user && isFocused) {
            loadGroups();
        }
    }, [user, isFocused]);

    const handleLogout = async () => {
        try {
            await logout();
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    const handleResetData = async () => {
        Alert.alert(
            "Reset Data",
            "Are you sure you want to delete ALL groups and expenses? This cannot be undone.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete All",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await clearAllTestingData(user.uid);
                            loadGroups(); // Refresh list
                            Alert.alert("Success", "All testing data cleared.");
                        } catch (error) {
                            Alert.alert("Error", "Failed to clear data.");
                        }
                    }
                }
            ]
        );
    };

    useEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <TouchableOpacity onPress={() => setMenuVisible(true)} style={{ marginRight: 15 }}>
                    <Text style={{ fontSize: 28, color: colors.textPrimary }}>☰</Text>
                </TouchableOpacity>
            ),
        });
    }, [navigation, colors]);

    const loadGroups = async () => {
        try {
            const userGroups = await getUserGroups(user.uid);
            setGroups(userGroups);
        } catch (error) {
            console.error(error);
        }
    };

    const handleLongPress = (group) => {
        if (group.createdBy !== user.uid) {
            Alert.alert("Permission Denied", "Only the group owner can rename or delete this group.");
            return;
        }

        Alert.alert(
            "Manage Group",
            `What do you want to do with "${group.name}"?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Rename",
                    onPress: () => {
                        setSelectedGroup(group);
                        setRenameModalVisible(true);
                    }
                },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: () => confirmDelete(group)
                }
            ]
        );
    };

    const confirmDelete = (group) => {
        Alert.alert(
            "Delete Group",
            `Are you sure you want to delete "${group.name}"? This action cannot be undone.`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await deleteGroup(group.id);
                            loadGroups();
                        } catch (error) {
                            Alert.alert("Error", "Failed to delete group.");
                        }
                    }
                }
            ]
        );
    };

    const handleRename = async (newName) => {
        if (!newName.trim()) return;
        try {
            await updateGroup(selectedGroup.id, newName);
            setRenameModalVisible(false);
            setSelectedGroup(null);
            loadGroups();
        } catch (error) {
            Alert.alert("Error", "Failed to rename group.");
        }
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={[styles.groupItem, { backgroundColor: colors.surface, borderColor: colors.secondary }]}
            onPress={() => navigation.navigate('GroupDetails', { groupId: item.id, groupName: item.name })}
            onLongPress={() => handleLongPress(item)}
            delayLongPress={500}
        >
            <Text style={[styles.groupName, { color: colors.textPrimary }]}>{item.name}</Text>
            <Text style={[styles.groupExpense, { color: colors.textSecondary }]}>Total Expense: ₹{item.totalExpense || 0}</Text>
        </TouchableOpacity>
    );

    return (
        <ScreenWrapper>
            <FlatList
                data={groups}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.textSecondary }]}>No groups found. Create one!</Text>}
                contentContainerStyle={styles.listContent}
            />
            <TouchableOpacity style={[styles.fab, { backgroundColor: colors.secondary }]} onPress={() => navigation.navigate('CreateGroup')}>
                <Text style={[styles.fabText, { color: colors.white }]}>+</Text>
            </TouchableOpacity>

            <RenameModal
                visible={renameModalVisible}
                initialValue={selectedGroup?.name || ''}
                onClose={() => setRenameModalVisible(false)}
                onSave={handleRename}
            />

            <MenuModal
                visible={menuVisible}
                onClose={() => setMenuVisible(false)}
                onReset={handleResetData}
                onLogout={handleLogout}
                onProfile={() => navigation.navigate('Profile')}
            />
        </ScreenWrapper>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    listContent: {
        padding: 20,
    },
    groupItem: {
        padding: 20,
        marginBottom: 15,
        borderRadius: 12,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
        borderWidth: 1,
    },
    groupName: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 5,
    },
    groupExpense: {
        fontSize: 14,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
    },
    fab: {
        position: 'absolute',
        width: 60,
        height: 60,
        alignItems: 'center',
        justifyContent: 'center',
        right: 30,
        bottom: 30,
        borderRadius: 30,
        elevation: 8,
    },
    fabText: {
        fontSize: 30,
    },
});
