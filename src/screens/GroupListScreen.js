import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { getUserGroups } from '../services/GroupService';
import { useAuth } from '../context/AuthContext';
import { useIsFocused } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from '../components/ThemeToggle';
import ScreenWrapper from '../components/ScreenWrapper';

export default function GroupListScreen({ navigation }) {
    const [groups, setGroups] = useState([]);
    const { user, logout } = useAuth();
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

    useEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ marginRight: 15 }}>
                        <ThemeToggle />
                    </View>
                    <TouchableOpacity onPress={handleLogout} style={{ marginRight: 15 }}>
                        <Text style={{ fontSize: 24 }}>🚪</Text>
                    </TouchableOpacity>
                </View>
            ),
        });
    }, [navigation]);

    const loadGroups = async () => {
        try {
            const userGroups = await getUserGroups(user.uid);
            setGroups(userGroups);
        } catch (error) {
            console.error(error);
        }
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={[styles.groupItem, { backgroundColor: colors.surface, borderColor: colors.secondary }]}
            onPress={() => navigation.navigate('GroupDetails', { groupId: item.id, groupName: item.name })}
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
