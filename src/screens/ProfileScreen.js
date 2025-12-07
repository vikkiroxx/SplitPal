import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import ScreenWrapper from '../components/ScreenWrapper';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';

import { clearAllTestingData } from '../services/CleanupService';

export default function ProfileScreen({ navigation }) {
    const { colors } = useTheme();
    const { user, updateUserProfile, deleteAccount } = useAuth();
    const [name, setName] = useState(user?.displayName || '');
    const [photoURL, setPhotoURL] = useState(user?.photoURL || null);
    const [loading, setLoading] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');

    useEffect(() => {
        if (user) {
            setName(user.displayName || '');
            setPhotoURL(user.photoURL || null);
            setPhoneNumber(user.phoneNumber || '');
        }
    }, [user]);

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.2, // Low quality to keep base64 string small
            base64: true,
        });

        if (!result.canceled) {
            // We can use the base64 directly if provided, or read from URI
            // ImagePicker with base64: true returns the base64 string
            if (result.assets[0].base64) {
                setPhotoURL(`data:image/jpeg;base64,${result.assets[0].base64}`);
            } else {
                setPhotoURL(result.assets[0].uri);
            }
        }
    };

    const handleSave = async () => {
        if (!name.trim()) {
            Alert.alert("Error", "Name cannot be empty");
            return;
        }

        setLoading(true);
        try {
            let finalPhotoURL = photoURL;

            // If it's a file URI (fallback), read it as base64
            if (photoURL && photoURL.startsWith('file://')) {
                const base64 = await FileSystem.readAsStringAsync(photoURL, { encoding: FileSystem.EncodingType.Base64 });
                finalPhotoURL = `data:image/jpeg;base64,${base64}`;
            }

            await updateUserProfile(name, finalPhotoURL, phoneNumber);
            setIsEditing(false);
            Alert.alert("Success", "Profile updated successfully!");
        } catch (error) {
            console.error("Profile Update Error:", error);
            Alert.alert("Error", "Failed to update profile: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteAccount = async () => {
        Alert.alert(
            "Delete Account",
            "Are you sure you want to delete your account permanently? This action cannot be undone.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            setLoading(true);
                            await clearAllTestingData(user.uid); // Clear data first
                            await deleteAccount(); // Then delete user
                        } catch (error) {
                            console.error("Delete Account Error:", error);
                            Alert.alert("Error", "Failed to delete account: " + error.message);
                            setLoading(false);
                        }
                    }
                }
            ]
        );
    };

    return (
        <ScreenWrapper>
            <View style={styles.container}>
                {/* ... (Header remains same) */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Text style={[styles.backText, { color: colors.primary }]}>← Back</Text>
                    </TouchableOpacity>
                    <Text style={[styles.title, { color: colors.textPrimary }]}>{isEditing ? 'Edit Profile' : 'My Profile'}</Text>
                    <TouchableOpacity onPress={() => isEditing ? handleSave() : setIsEditing(true)} disabled={loading}>
                        {loading ? (
                            <ActivityIndicator size="small" color={colors.primary} />
                        ) : (
                            <Text style={[styles.actionText, { color: colors.primary }]}>{isEditing ? 'Save' : 'Edit'}</Text>
                        )}
                    </TouchableOpacity>
                </View>

                <View style={styles.content}>
                    {/* ... (Avatar remains same) */}
                    <TouchableOpacity onPress={isEditing ? pickImage : null} style={styles.avatarContainer}>
                        {photoURL ? (
                            <Image source={{ uri: photoURL }} style={styles.avatar} />
                        ) : (
                            <View style={[styles.placeholderAvatar, { backgroundColor: colors.primary }]}>
                                <Text style={styles.placeholderText}>
                                    {(name || user?.email || '?').charAt(0).toUpperCase()}
                                </Text>
                            </View>
                        )}
                        {isEditing && (
                            <View style={[styles.editBadge, { backgroundColor: colors.secondary }]}>
                                <Text style={styles.editBadgeText}>📷</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    <View style={styles.form}>
                        <Text style={[styles.label, { color: colors.textSecondary }]}>Name</Text>
                        {isEditing ? (
                            <TextInput
                                style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]}
                                value={name}
                                onChangeText={setName}
                                placeholder="Enter your name"
                                placeholderTextColor={colors.textSecondary}
                            />
                        ) : (
                            <Text style={[styles.value, { color: colors.textPrimary }]}>{name || 'Not set'}</Text>
                        )}

                        <Text style={[styles.label, { color: colors.textSecondary, marginTop: 20 }]}>Phone Number</Text>
                        {isEditing ? (
                            <TextInput
                                style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]}
                                value={phoneNumber}
                                onChangeText={setPhoneNumber}
                                placeholder="+91 9876543210"
                                placeholderTextColor={colors.textSecondary}
                                keyboardType="phone-pad"
                            />
                        ) : (
                            <Text style={[styles.value, { color: colors.textPrimary }]}>{phoneNumber || 'Not set'}</Text>
                        )}

                        <Text style={[styles.label, { color: colors.textSecondary, marginTop: 20 }]}>Email</Text>
                        <Text style={[styles.value, { color: colors.textPrimary }]}>{user?.email}</Text>
                    </View>
                </View>


                {/* Delete Account Button - Bottom Left */}
                <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={handleDeleteAccount}
                    disabled={loading}
                >
                    <Text style={styles.deleteText}>Delete Account</Text>
                </TouchableOpacity>
            </View>
        </ScreenWrapper>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 30,
    },
    backButton: {
        padding: 5,
    },
    backText: {
        fontSize: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    actionText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    content: {
        alignItems: 'center',
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 30,
    },
    avatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
    },
    placeholderAvatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
        justifyContent: 'center',
        alignItems: 'center',
    },
    placeholderText: {
        fontSize: 48,
        color: '#fff',
        fontWeight: 'bold',
    },
    editBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#fff',
    },
    editBadgeText: {
        fontSize: 16,
    },
    form: {
        width: '100%',
    },
    label: {
        fontSize: 14,
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
    },
    value: {
        fontSize: 18,
        fontWeight: '500',
        paddingVertical: 8,
    },
    deleteButton: {
        position: 'absolute',
        bottom: 30,
        left: 20,
        padding: 10,
    },
    deleteText: {
        color: '#FF3B30',
        fontSize: 16,
        fontWeight: 'bold',
    },
});
