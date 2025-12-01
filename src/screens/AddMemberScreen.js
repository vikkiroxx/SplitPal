import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity, Linking } from 'react-native';
import { addMemberToGroup } from '../services/GroupService';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useTheme } from '../context/ThemeContext';

export default function AddMemberScreen({ route, navigation }) {
    const { groupId } = route.params;
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const { colors } = useTheme();

    const handleAddMember = async () => {
        if (!email.trim()) {
            Alert.alert('Error', 'Please enter an email address');
            return;
        }

        setLoading(true);
        try {
            // Find user by email
            const q = query(collection(db, 'users'), where('email', '==', email.trim()));
            const querySnapshot = await getDocs(q);

            if (querySnapshot.empty) {
                setLoading(false);
                Alert.alert(
                    'User Not Found',
                    'This user is not on SplitPal yet. Would you like to send them an invite?',
                    [
                        { text: 'Cancel', style: 'cancel' },
                        {
                            text: 'Send Invite',
                            onPress: () => sendInviteEmail(email.trim())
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

    const sendInviteEmail = (email) => {
        const subject = 'Join me on SplitPal';
        const body = 'Hey! I want to add you to a group on SplitPal to split expenses. Download the app and sign up!';
        const url = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        Linking.openURL(url).catch(err => console.error('An error occurred', err));
        navigation.goBack();
    };

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Add Member by Email</Text>
            <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.textPrimary }]}
                value={email}
                onChangeText={setEmail}
                placeholder="user@example.com"
                placeholderTextColor={colors.placeholder}
                autoCapitalize="none"
                keyboardType="email-address"
            />
            <TouchableOpacity style={[styles.button, { backgroundColor: colors.primary }]} onPress={handleAddMember} disabled={loading}>
                <Text style={[styles.buttonText, { color: colors.white }]}>{loading ? "Adding..." : "Add Member"}</Text>
            </TouchableOpacity>
        </View>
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
    button: {
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
    },
    buttonText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
});
