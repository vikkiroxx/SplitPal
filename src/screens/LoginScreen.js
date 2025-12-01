import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Alert, TouchableOpacity } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

import ScreenWrapper from '../components/ScreenWrapper';

export default function LoginScreen({ navigation }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { login, guestLogin } = useAuth();
    const { colors } = useTheme();
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        setLoading(true);
        try {
            await login(email, password);
        } catch (error) {
            Alert.alert('Login Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleGuestLogin = async () => {
        try {
            await guestLogin();
        } catch (error) {
            Alert.alert('Guest Login Error', error.message);
        }
    };

    return (
        <ScreenWrapper>
            <View style={styles.container}>
                <Text style={[styles.title, { color: colors.primary }]}>SplitPal</Text>
                <TextInput
                    placeholder="Email"
                    value={email}
                    onChangeText={setEmail}
                    style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.textPrimary }]}
                    autoCapitalize="none"
                    placeholderTextColor={colors.placeholder}
                />
                <TextInput
                    placeholder="Password"
                    value={password}
                    onChangeText={setPassword}
                    style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.textPrimary }]}
                    secureTextEntry
                    placeholderTextColor={colors.placeholder}
                />

                <TouchableOpacity style={[styles.primaryButton, { backgroundColor: colors.primary }]} onPress={handleLogin} disabled={loading}>
                    <Text style={[styles.buttonText, { color: colors.white }]}>{loading ? 'Logging in...' : 'Login'}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.secondaryButton} onPress={() => navigation.navigate('Signup')}>
                    <Text style={[styles.secondaryButtonText, { color: colors.primary }]}>Create Account</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={handleGuestLogin}>
                    <Text style={[styles.guestText, { color: colors.textSecondary }]}>Continue as Guest</Text>
                </TouchableOpacity>
            </View>
        </ScreenWrapper>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        padding: 20,
    },
    title: {
        fontSize: 40,
        fontWeight: 'bold',
        marginBottom: 40,
        textAlign: 'center',
    },
    input: {
        borderWidth: 1,
        padding: 15,
        marginBottom: 15,
        borderRadius: 8,
        fontSize: 16,
    },
    primaryButton: {
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 15,
    },
    buttonText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    secondaryButton: {
        padding: 15,
        alignItems: 'center',
        marginBottom: 10,
    },
    secondaryButtonText: {
        fontSize: 16,
        fontWeight: '600',
    },
    guestText: {
        textAlign: 'center',
        fontSize: 14,
        marginTop: 20,
        textDecorationLine: 'underline',
    },
});
