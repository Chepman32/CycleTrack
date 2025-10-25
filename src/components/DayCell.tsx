import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Canvas, Circle, Group } from '@shopify/react-native-skia';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useTheme, spacing, typography } from '../theme';
import * as Haptics from 'expo-haptics';

interface DayCellProps {
  date: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isPeriod: boolean;
  isFertile: boolean;
  isOvulation: boolean;
  isPredicted: boolean;
  onPress: (date: string) => void;
  onLongPress?: (date: string) => void;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export const DayCell: React.FC<DayCellProps> = ({
  date,
  dayNumber,
  isCurrentMonth,
  isToday,
  isPeriod,
  isFertile,
  isOvulation,
  isPredicted,
  onPress,
  onLongPress,
}) => {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress(date);
  };

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onLongPress?.(date);
  };

  const handlePressIn = () => {
    scale.value = withSpring(0.9, { stiffness: 400, damping: 20 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { stiffness: 400, damping: 20 });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const getBackgroundColor = () => {
    if (isPeriod) return colors.period;
    if (isOvulation) return colors.ovulation;
    if (isFertile) return colors.fertile;
    if (isPredicted) return colors.predicted;
    if (isToday) return colors.primary + '20'; // 20% opacity
    return 'transparent';
  };

  const getTextColor = () => {
    if (!isCurrentMonth) return colors.textTertiary;
    if (isPeriod || isOvulation) return '#FFFFFF';
    if (isToday) return colors.primary;
    return colors.text;
  };

  const cellSize = 44;

  return (
    <AnimatedTouchable
      onPress={handlePress}
      onLongPress={handleLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.container,
        animatedStyle,
        { width: cellSize, height: cellSize },
      ]}
      accessibilityLabel={`${date}${isPeriod ? ', Period day' : ''}${
        isFertile ? ', Fertile window' : ''
      }${isOvulation ? ', Ovulation day' : ''}`}
      accessibilityRole="button"
    >
      <View
        style={[
          styles.background,
          {
            backgroundColor: getBackgroundColor(),
            borderRadius: cellSize / 2,
            borderWidth: isToday ? 2 : 0,
            borderColor: isToday ? colors.primary : 'transparent',
          },
        ]}
      >
        <Text
          style={[
            styles.dayText,
            {
              color: getTextColor(),
              fontSize: typography.sizes.md,
              fontWeight: isToday ? typography.weights.bold : typography.weights.regular,
            },
          ]}
        >
          {dayNumber}
        </Text>
        {(isPeriod || isFertile || isOvulation) && (
          <View style={styles.indicator}>
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: isPeriod
                    ? colors.period
                    : isOvulation
                    ? colors.ovulation
                    : colors.fertile,
                },
              ]}
            />
          </View>
        )}
      </View>
    </AnimatedTouchable>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  background: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dayText: {
    textAlign: 'center',
  },
  indicator: {
    position: 'absolute',
    bottom: 4,
    alignSelf: 'center',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
