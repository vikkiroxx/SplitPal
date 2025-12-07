import React, { useEffect } from 'react';
import { DefaultTheme, NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { processRecurringExpenses } from '../services/RecurringExpenseService';
import { useTheme } from '../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';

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
import AnalyticsScreen from '../screens/AnalyticsScreen';
import FriendsScreen from '../screens/FriendsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
    const { colors } = useTheme();

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.textPrimary,
                tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.textSecondary,
                tabBarIcon: ({ focused, color, size }) => {
                    let iconName;

                    if (route.name === 'Groups') {
                        iconName = focused ? 'people' : 'people-outline';
                    } else if (route.name === 'Friends') {
                        iconName = focused ? 'person' : 'person-outline';
                    } else if (route.name === 'Activity') {
                        iconName = focused ? 'pulse' : 'pulse-outline';
                    } else if (route.name === 'Account') {
                        iconName = focused ? 'settings' : 'settings-outline';
                    }

                    return <Ionicons name={iconName} size={size} color={color} />;
                },
            })}
        >
            <Tab.Screen name="Groups" component={GroupListScreen} options={{ title: 'Groups' }} />
            <Tab.Screen name="Friends" component={FriendsScreen} options={{ title: 'Friends' }} />
            <Tab.Screen name="Activity" component={ActivityFeedScreen} options={{ title: 'Activity' }} />
            <Tab.Screen name="Account" component={ProfileScreen} options={{ title: 'Account' }} />
        </Tab.Navigator>
    );
}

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
                        <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
                        <Stack.Screen name="CreateGroup" component={CreateGroupScreen} options={{ title: 'Create Group' }} />
                        <Stack.Screen name="GroupDetails" component={GroupDetailsScreen} options={{ title: 'Group Details' }} />
                        <Stack.Screen name="AddExpense" component={AddExpenseScreen} options={{ title: 'Add Expense' }} />
                        <Stack.Screen name="AddMember" component={AddMemberScreen} options={{ title: 'Add Member' }} />
                        <Stack.Screen name="Balance" component={BalanceScreen} options={{ title: 'Balances' }} />
                        <Stack.Screen name="ExpenseDetails" component={ExpenseDetailsScreen} options={{ title: 'Expense Details' }} />
                        <Stack.Screen name="Analytics" component={AnalyticsScreen} options={{ title: 'Analytics' }} />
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
