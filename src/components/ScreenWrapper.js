import React from 'react';
import { StyleSheet, View, Dimensions, StatusBar } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect, Path, G } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';

const { width, height } = Dimensions.get('window');

export default function ScreenWrapper({ children, style }) {
    const { colors } = useTheme();

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <StatusBar barStyle={colors.statusBarStyle} backgroundColor={colors.background} />
            <View style={styles.backgroundContainer}>
                <Svg height="100%" width="100%">
                    <Defs>
                        <Pattern
                            id="randomPattern"
                            x="0"
                            y="0"
                            width="120"
                            height="120"
                            patternUnits="userSpaceOnUse"
                            patternTransform="rotate(15)"
                        >
                            {/* Scattered Circles - Primary Color */}
                            <Circle cx="10" cy="10" r="2" fill={colors.primary} fillOpacity="0.1" />
                            <Circle cx="50" cy="30" r="4" stroke={colors.primary} strokeWidth="1" strokeOpacity="0.1" fill="none" />
                            <Circle cx="90" cy="15" r="3" fill={colors.primary} fillOpacity="0.08" />
                            <Circle cx="30" cy="80" r="5" stroke={colors.primary} strokeWidth="1" strokeOpacity="0.08" fill="none" />
                            <Circle cx="110" cy="90" r="2" fill={colors.primary} fillOpacity="0.1" />

                            {/* Scattered Circles - Secondary Color (Orange) */}
                            <Circle cx="70" cy="60" r="3" fill={colors.secondary} fillOpacity="0.1" />
                            <Circle cx="20" cy="100" r="2" stroke={colors.secondary} strokeWidth="1" strokeOpacity="0.15" fill="none" />
                            <Circle cx="100" cy="40" r="4" stroke={colors.secondary} strokeWidth="1" strokeOpacity="0.1" fill="none" />

                            {/* Triangles / Geometric accents */}
                            <Path d="M40 10 L45 20 L35 20 Z" fill={colors.primary} fillOpacity="0.05" />
                            <Path d="M80 80 L85 90 L75 90 Z" stroke={colors.secondary} strokeWidth="1" strokeOpacity="0.1" fill="none" />

                            {/* Crosses */}
                            <G opacity="0.1">
                                <Path d="M60 10 L60 20 M55 15 L65 15" stroke={colors.primary} strokeWidth="1.5" />
                                <Path d="M10 50 L10 60 M5 55 L15 55" stroke={colors.secondary} strokeWidth="1.5" />
                                <Path d="M90 100 L90 110 M85 105 L95 105" stroke={colors.primary} strokeWidth="1.5" />
                            </G>
                        </Pattern>
                    </Defs>

                    {/* Background Color */}
                    <Rect x="0" y="0" width="100%" height="100%" fill={colors.background} />

                    {/* Overlay Pattern */}
                    <Rect x="0" y="0" width="100%" height="100%" fill="url(#randomPattern)" />
                </Svg>
            </View>
            <View style={[styles.content, style]}>
                {children}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    backgroundContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
    },
    content: {
        flex: 1,
    },
});
