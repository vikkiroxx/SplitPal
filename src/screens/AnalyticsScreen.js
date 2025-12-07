import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, ActivityIndicator, ScrollView } from 'react-native';
import { PieChart } from 'react-native-chart-kit';
import { getGroupExpenses } from '../services/ExpenseService';
import { useTheme } from '../context/ThemeContext';
import ScreenWrapper from '../components/ScreenWrapper';

const screenWidth = Dimensions.get('window').width;

const CHART_COLORS = [
    '#FF6384', // Red
    '#36A2EB', // Blue
    '#FFCE56', // Yellow
    '#4BC0C0', // Teal
    '#9966FF', // Purple
    '#FF9F40', // Orange
    '#C9CBCF', // Grey
    '#7BC043', // Green
    '#E55934', // Burnt Orange
];

export default function AnalyticsScreen({ route }) {
    const { groupId } = route.params;
    const { colors } = useTheme();
    const [loading, setLoading] = useState(true);
    const [chartData, setChartData] = useState([]);
    const [totalSpent, setTotalSpent] = useState(0);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const expenses = await getGroupExpenses(groupId);

            // Filter out settlements
            const realExpenses = expenses.filter(e => e.description !== 'Settlement');

            const categoryTotals = {};
            let total = 0;

            realExpenses.forEach(exp => {
                const cat = exp.category || 'General';
                categoryTotals[cat] = (categoryTotals[cat] || 0) + exp.amount;
                total += exp.amount;
            });

            setTotalSpent(total);

            const data = Object.keys(categoryTotals).map((cat, index) => ({
                name: cat,
                population: categoryTotals[cat],
                color: CHART_COLORS[index % CHART_COLORS.length],
                legendFontColor: colors.textPrimary,
                legendFontSize: 14,
            }));

            // Sort by amount descending
            data.sort((a, b) => b.population - a.population);

            setChartData(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <ScreenWrapper>
            <ScrollView contentContainerStyle={styles.container}>
                <Text style={[styles.title, { color: colors.textPrimary }]}>Expense Breakdown</Text>

                <View style={[styles.totalContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Total Spent</Text>
                    <Text style={[styles.totalAmount, { color: colors.primary }]}>₹{totalSpent.toFixed(2)}</Text>
                </View>

                {chartData.length > 0 ? (
                    <View style={styles.chartContainer}>
                        <PieChart
                            data={chartData}
                            width={screenWidth - 32}
                            height={220}
                            chartConfig={{
                                color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                            }}
                            accessor={"population"}
                            backgroundColor={"transparent"}
                            paddingLeft={"15"}
                            center={[10, 0]}
                            absolute
                        />
                    </View>
                ) : (
                    <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No expenses to show.</Text>
                )}

                <View style={styles.listContainer}>
                    {chartData.map((item, index) => (
                        <View key={index} style={[styles.listItem, { borderBottomColor: colors.border }]}>
                            <View style={styles.row}>
                                <View style={[styles.colorDot, { backgroundColor: item.color }]} />
                                <Text style={[styles.catName, { color: colors.textPrimary }]}>{item.name}</Text>
                            </View>
                            <Text style={[styles.catAmount, { color: colors.textPrimary }]}>₹{item.population.toFixed(2)}</Text>
                        </View>
                    ))}
                </View>
            </ScrollView>
        </ScreenWrapper>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
        paddingBottom: 40,
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
    },
    totalContainer: {
        padding: 20,
        borderRadius: 16,
        alignItems: 'center',
        marginBottom: 24,
        borderWidth: 1,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    totalLabel: {
        fontSize: 14,
        marginBottom: 4,
    },
    totalAmount: {
        fontSize: 32,
        fontWeight: 'bold',
    },
    chartContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 50,
        fontSize: 16,
    },
    listContainer: {
        marginTop: 10,
    },
    listItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    colorDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: 10,
    },
    catName: {
        fontSize: 16,
        fontWeight: '500',
    },
    catAmount: {
        fontSize: 16,
        fontWeight: 'bold',
    },
});
