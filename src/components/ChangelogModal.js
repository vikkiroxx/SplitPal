import React, { useState, useEffect } from 'react';
import { View, Text, Modal, StyleSheet, TouchableOpacity, ScrollView, Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { CHANGELOGS } from '../constants/Changelogs';
import { useTheme } from '../context/ThemeContext';

const STORAGE_KEY = 'last_viewed_version';

export default function ChangelogModal() {
    const [visible, setVisible] = useState(false);
    const [currentChangelog, setCurrentChangelog] = useState(null);
    const { colors } = useTheme();

    useEffect(() => {
        checkVersion();
    }, []);

    const checkVersion = async () => {
        try {
            const currentVersion = Constants.expoConfig?.version || '1.0.0';
            const lastVersion = await AsyncStorage.getItem(STORAGE_KEY);

            if (currentVersion !== lastVersion) {
                // Find changelog for current version
                const changelog = CHANGELOGS.find(log => log.version === currentVersion);

                if (changelog) {
                    setCurrentChangelog(changelog);
                    setVisible(true);
                }
            }
        } catch (error) {
            console.error('Error checking changelog version:', error);
        }
    };

    const handleClose = async () => {
        try {
            const currentVersion = Constants.expoConfig?.version || '1.0.0';
            await AsyncStorage.setItem(STORAGE_KEY, currentVersion);
            setVisible(false);
        } catch (error) {
            console.error('Error saving version:', error);
            setVisible(false);
        }
    };

    if (!currentChangelog) return null;

    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={visible}
            onRequestClose={handleClose}
        >
            <View style={styles.centeredView}>
                <View style={[styles.modalView, { backgroundColor: colors.surface }]}>
                    <View style={styles.header}>
                        <Text style={[styles.title, { color: colors.textPrimary }]}>
                            {currentChangelog.title}
                        </Text>
                        <Text style={[styles.version, { color: colors.primary }]}>
                            v{currentChangelog.version}
                        </Text>
                    </View>

                    <ScrollView style={styles.scrollView}>
                        {currentChangelog.changes.map((change, index) => (
                            <View key={index} style={styles.changeItem}>
                                <Text style={[styles.bullet, { color: colors.primary }]}>•</Text>
                                <Text style={[styles.changeText, { color: colors.textSecondary }]}>
                                    {change}
                                </Text>
                            </View>
                        ))}
                    </ScrollView>

                    <TouchableOpacity
                        style={[styles.button, { backgroundColor: colors.primary }]}
                        onPress={handleClose}
                    >
                        <Text style={styles.buttonText}>Awesome! 🚀</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    centeredView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        padding: 20,
    },
    modalView: {
        width: '100%',
        maxWidth: 400,
        borderRadius: 20,
        padding: 25,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
    },
    header: {
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 5,
    },
    version: {
        fontSize: 16,
        fontWeight: '600',
    },
    scrollView: {
        width: '100%',
        maxHeight: 300,
        marginBottom: 20,
    },
    changeItem: {
        flexDirection: 'row',
        marginBottom: 12,
        paddingHorizontal: 10,
    },
    bullet: {
        fontSize: 18,
        marginRight: 10,
        lineHeight: 24,
    },
    changeText: {
        fontSize: 16,
        lineHeight: 24,
        flex: 1,
    },
    button: {
        borderRadius: 12,
        padding: 15,
        elevation: 2,
        width: '100%',
        alignItems: 'center',
    },
    buttonText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 16,
    },
});
