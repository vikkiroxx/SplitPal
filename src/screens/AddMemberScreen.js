import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity, Linking, Modal, FlatList, ActivityIndicator } from 'react-native';
import { addMemberToGroup } from '../services/GroupService';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useTheme } from '../context/ThemeContext';
import * as Contacts from 'expo-contacts';

export default function AddMemberScreen({ route, navigation }) {
    const { groupId } = route.params;
    const [inputValue, setInputValue] = useState('');
    const [loading, setLoading] = useState(false);
    const { colors } = useTheme();

    // Contacts State
    const [contactsModalVisible, setContactsModalVisible] = useState(false);
    const [contacts, setContacts] = useState([]);
    const [loadingContacts, setLoadingContacts] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const handleAddMember = async () => {
        if (!inputValue.trim()) {
            Alert.alert('Error', 'Please enter an email or phone number');
            return;
        }

        setLoading(true);
        try {
            const input = inputValue.trim();
            const isEmail = input.includes('@');
            const field = isEmail ? 'email' : 'phoneNumber';

            // Find user by email or phone number
            const q = query(collection(db, 'users'), where(field, '==', input));
            const querySnapshot = await getDocs(q);

            if (querySnapshot.empty) {
                setLoading(false);
                Alert.alert(
                    'User Not Found',
                    `This user is not on SplitPal yet. Would you like to send them an invite?`,
                    [
                        { text: 'Cancel', style: 'cancel' },
                        {
                            text: 'Send Invite',
                            onPress: () => sendInvite(input, isEmail)
                        }
                    ]
                );
                return;
            }

            const userToAdd = querySnapshot.docs[0];
            await addMemberToGroup(groupId, userToAdd.id);
            Alert.alert('Success', 'Member added successfully');
            navigation.goBack();
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Failed to add member');
        } finally {
            setLoading(false);
        }
    };

    const sendInvite = (contact, isEmail) => {
        const subject = 'Join me on SplitPal';
        const body = 'Hey! I want to add you to a group on SplitPal to split expenses. Download the app and sign up!';

        let url;
        if (isEmail) {
            url = `mailto:${contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        } else {
            // SMS for phone number
            url = `sms:${contact}?body=${encodeURIComponent(body)}`;
        }

        Linking.openURL(url).catch(err => console.error('An error occurred', err));
        navigation.goBack();
    };

    const openContacts = async () => {
        const { status } = await Contacts.requestPermissionsAsync();
        if (status === 'granted') {
            setContactsModalVisible(true);
            setLoadingContacts(true);
            const { data } = await Contacts.getContactsAsync({
                fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Emails],
            });

            // Filter contacts that have at least a phone number or email
            const validContacts = data.filter(c => (c.phoneNumbers && c.phoneNumbers.length > 0) || (c.emails && c.emails.length > 0));
            // Sort by name
            validContacts.sort((a, b) => (a.name || '').localeCompare(b.name || ''));

            setContacts(validContacts);
            setLoadingContacts(false);
        } else {
            Alert.alert('Permission Denied', 'Permission to access contacts was denied');
        }
    };

    const handleContactSelect = (contact) => {
        let selectedValue = '';
        if (contact.phoneNumbers && contact.phoneNumbers.length > 0) {
            // Prefer mobile number, clean it up
            let number = contact.phoneNumbers[0].number;
            // Basic cleanup: remove spaces, dashes, parentheses
            number = number.replace(/[\s\-()]/g, '');
            selectedValue = number;
        } else if (contact.emails && contact.emails.length > 0) {
            selectedValue = contact.emails[0].email;
        }

        if (selectedValue) {
            setInputValue(selectedValue);
            setContactsModalVisible(false);
        } else {
            Alert.alert("No Info", "This contact has no phone number or email.");
        }
    };

    const filteredContacts = contacts.filter(contact => {
        const name = contact.name ? contact.name.toLowerCase() : '';
        const query = searchQuery.toLowerCase();
        return name.includes(query);
    });

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Add Member</Text>
            <Text style={[styles.subLabel, { color: colors.textSecondary }]}>Enter Email or Phone Number</Text>

            <View style={styles.inputContainer}>
                <TextInput
                    style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.textPrimary }]}
                    value={inputValue}
                    onChangeText={setInputValue}
                    placeholder="user@example.com or +919876543210"
                    placeholderTextColor={colors.placeholder}
                    autoCapitalize="none"
                />
                <TouchableOpacity onPress={openContacts} style={styles.contactIcon}>
                    <Text style={{ fontSize: 24 }}>📒</Text>
                </TouchableOpacity>
            </View>

            <TouchableOpacity style={[styles.button, { backgroundColor: colors.primary }]} onPress={handleAddMember} disabled={loading}>
                <Text style={[styles.buttonText, { color: colors.white }]}>{loading ? "Adding..." : "Add Member"}</Text>
            </TouchableOpacity>

            {/* Contacts Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={contactsModalVisible}
                onRequestClose={() => setContactsModalVisible(false)}
            >
                <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
                    <View style={styles.modalHeader}>
                        <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Select Contact</Text>
                        <TouchableOpacity onPress={() => setContactsModalVisible(false)}>
                            <Text style={[styles.closeText, { color: colors.primary }]}>Close</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={[styles.searchContainer, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}>
                        <Text style={styles.searchIcon}>🔍</Text>
                        <TextInput
                            style={[styles.searchInput, { color: colors.textPrimary }]}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            placeholder="Search contacts..."
                            placeholderTextColor={colors.placeholder}
                        />
                    </View>

                    {loadingContacts ? (
                        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
                    ) : (
                        <FlatList
                            data={filteredContacts}
                            keyExtractor={(item) => item.id}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={[styles.contactItem, { borderBottomColor: colors.border }]}
                                    onPress={() => handleContactSelect(item)}
                                >
                                    <Text style={[styles.contactName, { color: colors.textPrimary }]}>{item.name}</Text>
                                    {item.phoneNumbers && item.phoneNumbers.length > 0 && (
                                        <Text style={[styles.contactDetail, { color: colors.textSecondary }]}>{item.phoneNumbers[0].number}</Text>
                                    )}
                                    {item.emails && item.emails.length > 0 && (
                                        <Text style={[styles.contactDetail, { color: colors.textSecondary }]}>{item.emails[0].email}</Text>
                                    )}
                                </TouchableOpacity>
                            )}
                        />
                    )}
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
    },
    label: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 5,
    },
    subLabel: {
        fontSize: 14,
        marginBottom: 15,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    input: {
        flex: 1,
        borderWidth: 1,
        padding: 12,
        borderRadius: 8,
        fontSize: 16,
    },
    contactIcon: {
        marginLeft: 10,
        padding: 5,
    },
    button: {
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
    },
    buttonText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    modalContainer: {
        flex: 1,
        marginTop: 50,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2
        },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    closeText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    contactItem: {
        paddingVertical: 15,
        borderBottomWidth: 1,
    },
    contactName: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    contactDetail: {
        fontSize: 14,
        marginTop: 2,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 10,
        marginBottom: 10,
    },
    searchIcon: {
        fontSize: 18,
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        paddingVertical: 12,
        fontSize: 16,
    },
});
