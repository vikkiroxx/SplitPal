import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { getGroupActivities, getAllActivities } from '../services/ActivityService';
import { useTheme } from '../context/ThemeContext';

import ScreenWrapper from '../components/ScreenWrapper';

export default function ActivityFeedScreen({ route }) {
    const { groupId, groupName } = route.params || {};
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const { colors } = useTheme();

    useEffect(() => {
        loadActivities();
    }, []);

    const loadActivities = async () => {
        try {
            let data = [];
            if (groupId) {
                data = await getGroupActivities(groupId);
            } else {
                data = await getAllActivities();
            }
            setActivities(data);
        } catch (error) {
            console.error("Error loading activities:", error);
        } finally {
            setLoading(false);
        }
    };

    const getIcon = (type) => {
        switch (type) {
            case 'EXPENSE': return '💰';
            case 'MEMBER': return '👤';
            case 'GROUP': return '🎉';
            default: return '📝';
        }
    };

    const renderItem = ({ item }) => (
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Text style={styles.icon}>{getIcon(item.type)}</Text>
            <View style={styles.content}>
                <Text style={[styles.message, { color: colors.textPrimary }]}>{item.message}</Text>
                <Text style={[styles.date, { color: colors.textSecondary }]}>{new Date(item.createdAt).toLocaleString()}</Text>
            </View>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <ScreenWrapper>
            <View style={styles.container}>
                <Text style={[styles.header, { color: colors.primary }]}>{groupId ? `Activity Feed for ${groupName}` : 'Recent Activity'}</Text>
                <FlatList
                    data={activities}
                    keyExtractor={item => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.textSecondary }]}>No activity yet.</Text>}
                />
            </View>
        </ScreenWrapper>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 16,
        textAlign: 'center',
    },
    list: {
        paddingBottom: 20,
    },
    card: {
        padding: 16,
        borderRadius: 8,
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 2,
    },
    icon: {
        fontSize: 24,
        marginRight: 16,
    },
    content: {
        flex: 1,
    },
    message: {
        fontSize: 16,
        marginBottom: 4,
    },
    date: {
        fontSize: 12,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 40,
        fontSize: 16,
    },
});
