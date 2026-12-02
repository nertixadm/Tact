import React, { useState, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { getScheduleProgress } from '../utils/utils';
import { COLORS } from '../style/style';

interface CustomProgressBarProps {
    timeRange: string;
}

export const CustomProgressBar = ({ timeRange }: CustomProgressBarProps) => {
    const [progress, setProgress] = useState(getScheduleProgress(timeRange));

    useEffect(() => {
        setProgress(getScheduleProgress(timeRange));
        const timer = setInterval(() => {
            setProgress(getScheduleProgress(timeRange));
        }, 30000);
        return () => clearInterval(timer);
    }, [timeRange]);

    return (
        <View style={styles.container}>
            <View style={styles.track}>
                <View style={[styles.bar, { width: `${progress}%` }]} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        width: '100%',
        paddingTop: 8,
        paddingBottom: 2,
    },
    track: {
        height: 4,
        backgroundColor: COLORS.divider,
        overflow: 'hidden',
        borderRadius: 2,
    },
    bar: {
        height: '100%',
        borderRadius: 2,
        backgroundColor: COLORS.accent,
    },
});
