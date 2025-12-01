import React, { useEffect, useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, Animated, Easing } from 'react-native';
import { useTheme } from '../context/ThemeContext';

// Configuration for the 8 rays/stars
// Start: Position as a Sun Ray (Radial)
// End: Position as a Star (Scattered)
const RAY_CONFIG = [
    { start: { x: 0, y: -16 }, end: { x: -10, y: -22, s: 0.5 } },   // Top -> Top Left
    { start: { x: 11, y: -11 }, end: { x: 15, y: -18, s: 0.4 } },   // Top Right -> Top Right
    { start: { x: 16, y: 0 }, end: { x: 20, y: -5, s: 0.6 } },      // Right -> Far Right
    { start: { x: 11, y: 11 }, end: { x: 12, y: 10, s: 0.3 } },     // Bottom Right -> Bottom Right
    { start: { x: 0, y: 16 }, end: { x: -5, y: 15, s: 0.5 } },      // Bottom -> Bottom
    { start: { x: -11, y: 11 }, end: { x: -18, y: 8, s: 0.4 } },    // Bottom Left -> Bottom Left
    { start: { x: -16, y: 0 }, end: { x: -22, y: -5, s: 0.5 } },    // Left -> Far Left
    { start: { x: -11, y: -11 }, end: { x: -15, y: -15, s: 0.3 } }, // Top Left -> Top Left
];

export default function ThemeToggle() {
    const { isDark, toggleTheme } = useTheme();
    const animatedValue = useRef(new Animated.Value(isDark ? 1 : 0)).current;

    useEffect(() => {
        Animated.timing(animatedValue, {
            toValue: isDark ? 1 : 0,
            duration: 500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
        }).start();
    }, [isDark]);

    // CSS Variables Mapping
    // --bgColor--night: #423966
    // --bgColor--day: #FFBF71 (from .day class)
    // --mooncolor: #D9FBFF

    const containerBg = animatedValue.interpolate({
        inputRange: [0, 1],
        outputRange: ['#FFBF71', '#423966'] // Day -> Night
    });

    const orbTranslateX = animatedValue.interpolate({
        inputRange: [0, 1],
        outputRange: [48, 4] // Right (Sun) -> Left (Moon)
        // CSS: Sun left 18em (right side), Moon left 3em (left side)
        // Container width 80. Orb width ~26.
        // Moon: Left 4. Sun: Left 80 - 26 - 4 = 50.
    });

    const orbScale = animatedValue.interpolate({
        inputRange: [0, 1],
        outputRange: [0.7, 1] // Sun (7em) -> Moon (10em)
    });

    const sunOpacity = animatedValue.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [1, 0, 0]
    });

    const moonOpacity = animatedValue.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: [0, 0, 1]
    });

    // Sun Rays Rotation
    const sunRotate = animatedValue.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '90deg']
    });

    return (
        <TouchableOpacity activeOpacity={1} onPress={toggleTheme}>
            <Animated.View style={[styles.container, { backgroundColor: containerBg }]}>
                <Animated.View
                    style={[
                        styles.orbContainer,
                        {
                            transform: [
                                { translateX: orbTranslateX },
                                { scale: orbScale }
                            ]
                        }
                    ]}
                >
                    {/* SUN BODY */}
                    <Animated.View style={[styles.sunContainer, { opacity: sunOpacity, transform: [{ rotate: sunRotate }] }]}>
                        <View style={styles.sunCircle} />
                    </Animated.View>

                    {/* RAYS / STARS */}
                    {/* These exist in both states but move/scale */}
                    {RAY_CONFIG.map((conf, i) => {
                        const translateX = animatedValue.interpolate({
                            inputRange: [0, 1],
                            outputRange: [conf.start.x, conf.end.x]
                        });
                        const translateY = animatedValue.interpolate({
                            inputRange: [0, 1],
                            outputRange: [conf.start.y, conf.end.y]
                        });
                        const scale = animatedValue.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, conf.end.s]
                        });

                        return (
                            <Animated.View
                                key={i}
                                style={[
                                    styles.ray,
                                    {
                                        transform: [
                                            { translateX },
                                            { translateY },
                                            { scale }
                                        ]
                                    }
                                ]}
                            />
                        );
                    })}

                    {/* MOON BODY */}
                    <Animated.View style={[styles.moonContainer, { opacity: moonOpacity }]}>
                        {/* Moon is created by a light circle with a dark circle overlapping top-left */}
                        <View style={styles.moonMain} />
                        <View style={styles.moonShadow} />
                    </Animated.View>
                </Animated.View>
            </Animated.View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        width: 80,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        overflow: 'hidden',
    },
    orbContainer: {
        position: 'absolute',
        width: 28,
        height: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    // SUN STYLES
    sunContainer: {
        position: 'absolute',
        width: 28,
        height: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sunCircle: {
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: '#fff',
    },
    ray: {
        position: 'absolute',
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#fff',
        // Start centered, then translate
    },
    // MOON STYLES
    moonContainer: {
        position: 'absolute',
        width: 28,
        height: 28,
    },
    moonMain: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#D9FBFF', // Moon Color
    },
    moonShadow: {
        position: 'absolute',
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#423966', // Matches Night BG
        top: -2,
        left: -4,
        // This creates the crescent shape by covering the top-left of the moonMain
    },
});
