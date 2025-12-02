import React, { useEffect } from 'react';
import { DefaultTheme, NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { processRecurringExpenses } from '../services/RecurringExpenseService';
import { useTheme } from '../context/ThemeContext';

// Auth Screens
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';

// App Screens
import GroupListScreen from '../screens/GroupListScreen';
import CreateGroupScreen from '../screens/CreateGroupScreen';
import GroupDetailsScreen from '../screens/GroupDetailsScreen';
import AddExpenseScreen from '../screens/AddExpenseScreen';
import ExpenseDetailsScreen from '../screens/ExpenseDetailsScreen';
import AddMemberScreen from '../screens/AddMemberScreen';
import BalanceScreen from '../screens/BalanceScreen';
import ActivityFeedScreen from '../screens/ActivityFeedScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
    const { user, loading } = useAuth();
    const { theme, colors, isDark } = useTheme();

    useEffect(() => {
        if (user) {
            // Check for recurring expenses when user is logged in
            processRecurringExpenses();
        }
    }, [user]);

    if (loading) {
        return null; // Or a loading spinner
    }

    const navigationTheme = isDark ? DarkTheme : DefaultTheme;
    const screenOptions = {
        headerStyle: {
            backgroundColor: colors.surface,
        },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
            fontWeight: 'bold',
        },
        contentStyle: {
            backgroundColor: colors.background,
        },
    };

    return (
        <NavigationContainer theme={navigationTheme}>
            <Stack.Navigator screenOptions={screenOptions}>
                {user ? (
                    <>
                        <Stack.Screen name="GroupList" component={GroupListScreen} options={{ title: 'My Groups' }} />
                        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'My Profile', headerShown: false }} />
                        <Stack.Screen name="CreateGroup" component={CreateGroupScreen} options={{ title: 'Create Group' }} />
                        <Stack.Screen name="GroupDetails" component={GroupDetailsScreen} options={{ title: 'Group Details' }} />
                        <Stack.Screen name="AddExpense" component={AddExpenseScreen} options={{ title: 'Add Expense' }} />
                        <Stack.Screen name="AddMember" component={AddMemberScreen} options={{ title: 'Add Member' }} />
                        <Stack.Screen name="Balance" component={BalanceScreen} options={{ title: 'Balances' }} />
                        <Stack.Screen name="ExpenseDetails" component={ExpenseDetailsScreen} options={{ title: 'Expense Details' }} />
                        <Stack.Screen name="ActivityFeed" component={ActivityFeedScreen} options={{ title: 'Activity Feed' }} />
                    </>
                ) : (
                    <>
                        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
                        <Stack.Screen name="Signup" component={SignupScreen} options={{ headerShown: false }} />
                    </>
                )}
            </Stack.Navigator>
        </NavigationContainer>
    );
}
