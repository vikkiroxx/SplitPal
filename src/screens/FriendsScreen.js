import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert, ActivityIndicator, Modal, TextInput } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import ScreenWrapper from '../components/ScreenWrapper';
import { getFriends, getFriendBalance, addFriend } from '../services/FriendService';
import { Ionicons } from '@expo/vector-icons';

export default function FriendsScreen() {
    const { colors } = useTheme();
    const navigation = useNavigation();
    const [friends, setFriends] = useState([]);
    const [loading, setLoading] = useState(true);
    const [overallOwed, setOverallOwed] = useState(0);

    // Modal State
    const [isModalVisible, setModalVisible] = useState(false);
    const [friendInput, setFriendInput] = useState('');
    const [addingFriend, setAddingFriend] = useState(false);

    const loadFriends = useCallback(async () => {
        setLoading(true);
        try {
            const friendsList = getFriends();
            const friendsWithBalance = await Promise.all(friendsList.map(async (friend) => {
                const balance = getFriendBalance(friend.friendId);
                return { ...friend, balance };
            }));

            setFriends(friendsWithBalance);

            const total = friendsWithBalance.reduce((acc, curr) => acc + curr.balance, 0);
            setOverallOwed(total);

        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadFriends();
        }, [loadFriends])
    );

    const handleAddFriendPress = () => {
        setFriendInput('');
        setModalVisible(true);
    };

    const handleAddFriendSubmit = async () => {
        if (!friendInput.trim()) {
            Alert.alert("Error", "Please enter an email or phone number");
            return;
        }

        setAddingFriend(true);
        try {
            await addFriend(friendInput.trim());
            setModalVisible(false);
            loadFriends();
            Alert.alert("Success", "Friend added successfully!");
        } catch (error) {
            Alert.alert("Error", error.message);
        } finally {
            setAddingFriend(false);
        }
    };

    const handleFriendPress = (friend) => {
        // Navigate to friend details or add expense with this friend
        // For now, maybe just an action sheet?
        // Or navigate to a specific FriendDetails screen (not created yet)
        Alert.alert(
            friend.displayName,
            `Balance: ₹${Math.abs(friend.balance).toFixed(2)} ${friend.balance > 0 ? '(owes you)' : friend.balance < 0 ? '(you owe)' : '(settled)'}`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Add Expense",
                    onPress: () => navigation.navigate('AddExpense', { friendId: friend.friendId })
                }
            ]
        );
    };

    const renderFriendItem = ({ item }) => {
        const isSettled = Math.abs(item.balance) < 0.01;
        const owesYou = item.balance > 0;

        return (
            <TouchableOpacity
                style={[styles.friendItem, { borderBottomColor: colors.border }]}
                onPress={() => handleFriendPress(item)}
            >
                <Image
                    source={item.photoURL ? { uri: item.photoURL } : null}
                    style={[styles.avatar, { backgroundColor: colors.primary }]}
                />
                {!item.photoURL && (
                    <View style={[styles.placeholderAvatar, { backgroundColor: colors.primary }]}>
                        <Text style={styles.placeholderText}>
                            {item.displayName ? item.displayName.charAt(0).toUpperCase() : '?'}
                        </Text>
                    </View>
                )}

                <View style={styles.friendInfo}>
                    <Text style={[styles.friendName, { color: colors.textPrimary }]}>{item.displayName}</Text>
                </View>

                <View style={styles.balanceContainer}>
                    {isSettled ? (
                        <Text style={[styles.settledText, { color: colors.textSecondary }]}>settled up</Text>
                    ) : (
                        <>
                            <Text style={[styles.balanceLabel, { color: owesYou ? colors.success : colors.error }]}>
                                {owesYou ? 'owes you' : 'you owe'}
                            </Text>
                            <Text style={[styles.balanceAmount, { color: owesYou ? colors.success : colors.error }]}>
                                ₹{Math.abs(item.balance).toFixed(2)}
                            </Text>
                        </>
                    )}
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <ScreenWrapper>
            <View style={styles.header}>
                <View>
                    <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Overall, you are owed</Text>
                    <Text style={[styles.headerAmount, { color: colors.success }]}>₹{overallOwed.toFixed(2)}</Text>
                </View>
                <TouchableOpacity onPress={handleAddFriendPress} style={styles.addIcon}>
                    <Ionicons name="person-add-outline" size={24} color={colors.primary} />
                </TouchableOpacity>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
            ) : (
                <FlatList
                    data={friends}
                    keyExtractor={item => item.id}
                    renderItem={renderFriendItem}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                                No friends added yet. Tap the icon above to add one!
                            </Text>
                        </View>
                    }
                />
            )}

            <TouchableOpacity
                style={[styles.fab, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate('AddExpense')}
            >
                <Text style={styles.fabText}>Add expense</Text>
            </TouchableOpacity>

            {/* Add Friend Modal */}
            <Modal
                transparent={true}
                visible={isModalVisible}
                animationType="fade"
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
                        <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Add New Friend</Text>
                        <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>Enter email address or phone number</Text>

                        <TextInput
                            style={[
                                styles.input,
                                {
                                    backgroundColor: colors.inputBackground,
                                    borderColor: colors.border,
                                    color: colors.textPrimary
                                }
                            ]}
                            placeholder="Email or Phone"
                            placeholderTextColor={colors.placeholder}
                            value={friendInput}
                            onChangeText={setFriendInput}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.cancelButton]}
                                onPress={() => setModalVisible(false)}
                            >
                                <Text style={[styles.modalButtonText, { color: colors.textSecondary }]}>Cancel</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalButton, { backgroundColor: colors.primary }]}
                                onPress={handleAddFriendSubmit}
                                disabled={addingFriend}
                            >
                                {addingFriend ? (
                                    <ActivityIndicator color="white" size="small" />
                                ) : (
                                    <Text style={[styles.modalButtonText, { color: 'white' }]}>Add Friend</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </ScreenWrapper>
    );
}

const styles = StyleSheet.create({
    header: {
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '500',
    },
    headerAmount: {
        fontSize: 24,
        fontWeight: 'bold',
        marginTop: 5,
    },
    addIcon: {
        padding: 10,
    },
    listContent: {
        paddingBottom: 80,
    },
    friendItem: {
        flexDirection: 'row',
        padding: 15,
        alignItems: 'center',
        borderBottomWidth: 1,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 15,
    },
    placeholderAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginRight: 15,
        justifyContent: 'center',
        alignItems: 'center',
        position: 'absolute',
        top: 15,
        left: 15,
        zIndex: -1,
    },
    placeholderText: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
    },
    friendInfo: {
        flex: 1,
    },
    friendName: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    balanceContainer: {
        alignItems: 'flex-end',
    },
    settledText: {
        fontSize: 14,
    },
    balanceLabel: {
        fontSize: 12,
        marginBottom: 2,
    },
    balanceAmount: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    emptyContainer: {
        padding: 40,
        alignItems: 'center',
    },
    emptyText: {
        textAlign: 'center',
        fontSize: 16,
    },
    fab: {
        position: 'absolute',
        bottom: 20,
        right: 20,
        borderRadius: 25,
        paddingVertical: 12,
        paddingHorizontal: 20,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        flexDirection: 'row',
        alignItems: 'center',
    },
    fabText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 16,
        marginLeft: 5,
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        width: '100%',
        maxWidth: 340,
        borderRadius: 20,
        padding: 20,
        elevation: 5,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 8,
        textAlign: 'center',
    },
    modalSubtitle: {
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 20,
    },
    input: {
        borderWidth: 1,
        borderRadius: 10,
        padding: 12,
        fontSize: 16,
        marginBottom: 20,
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    modalButton: {
        flex: 1,
        padding: 12,
        borderRadius: 10,
        alignItems: 'center',
        marginHorizontal: 5,
    },
    cancelButton: {
        backgroundColor: 'transparent',
    },
    modalButtonText: {
        fontWeight: 'bold',
        fontSize: 16,
    }
});
