import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isToday,
} from 'date-fns';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
} from 'react-native-reanimated';
import { useTheme, spacing, typography } from '../theme';
import { useStore, selectPeriodDays, selectFertileDays, selectOvulationDate } from '../store';
import { DayCell } from '../components/DayCell';
import { IconButton } from '../components/IconButton';
import { Card } from '../components/Card';

const { width } = Dimensions.get('window');

export const CalendarScreen: React.FC = () => {
  const { colors } = useTheme();
  const currentMonth = useStore((state) => state.currentMonth);
  const setCurrentMonth = useStore((state) => state.setCurrentMonth);
  const showDailyLogSheet = useStore((state) => state.showDailyLogSheet);
  const periodDays = useStore(selectPeriodDays);
  const fertileDays = useStore(selectFertileDays);
  const ovulationDate = useStore(selectOvulationDate);
  const cycleDay = useStore((state) => state.getDaysUntilPeriod());
  const currentPhase = useStore((state) => state.getCurrentPhase());

  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  // Get all days to display in calendar (including prev/next month days)
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calendarStart = startOfWeek(monthStart);
    const calendarEnd = endOfWeek(monthEnd);

    return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  }, [currentMonth]);

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const handlePrevMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1));
  };

  const handleDayPress = (date: string) => {
    showDailyLogSheet(date);
  };

  const handleDayLongPress = (date: string) => {
    // Quick mark as period day
    showDailyLogSheet(date);
  };

  const headerAnimatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(scrollY.value, [0, 100], [1, 0.8]);
    const translateY = interpolate(scrollY.value, [0, 100], [0, -10]);

    return {
      opacity,
      transform: [{ translateY }],
    };
  });

  const renderHeader = () => (
    <Animated.View style={[styles.header, headerAnimatedStyle]}>
      <View style={styles.headerTop}>
        <Text style={[styles.monthTitle, { color: colors.text }]}>
          {format(currentMonth, 'MMMM yyyy')}
        </Text>
        <View style={styles.headerButtons}>
          <IconButton
            icon={<Text style={{ color: colors.primary }}>←</Text>}
            onPress={handlePrevMonth}
            accessibilityLabel="Previous month"
          />
          <IconButton
            icon={<Text style={{ color: colors.primary }}>→</Text>}
            onPress={handleNextMonth}
            accessibilityLabel="Next month"
          />
        </View>
      </View>

      {cycleDay !== null && (
        <Card elevated style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                Days until period
              </Text>
              <Text style={[styles.summaryValue, { color: colors.primary }]}>
                {cycleDay > 0 ? cycleDay : 'Today!'}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
                Phase
              </Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>
                {currentPhase}
              </Text>
            </View>
          </View>
          <Text style={[styles.tipText, { color: colors.textTertiary }]}>
            Tap any day to log symptoms and moods
          </Text>
        </Card>
      )}
    </Animated.View>
  );

  const renderWeekDays = () => (
    <View style={styles.weekDaysRow}>
      {weekDays.map((day) => (
        <View key={day} style={styles.weekDayCell}>
          <Text style={[styles.weekDayText, { color: colors.textSecondary }]}>
            {day}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderCalendarGrid = () => {
    const rows: JSX.Element[] = [];
    const totalDays = calendarDays.length;
    const numWeeks = totalDays / 7;

    for (let week = 0; week < numWeeks; week++) {
      const weekDays: JSX.Element[] = [];

      for (let day = 0; day < 7; day++) {
        const dayIndex = week * 7 + day;
        const date = calendarDays[dayIndex];
        const dateString = format(date, 'yyyy-MM-dd');

        weekDays.push(
          <DayCell
            key={dateString}
            date={dateString}
            dayNumber={date.getDate()}
            isCurrentMonth={isSameMonth(date, currentMonth)}
            isToday={isToday(date)}
            isPeriod={periodDays.includes(dateString)}
            isFertile={fertileDays.includes(dateString)}
            isOvulation={ovulationDate === dateString}
            isPredicted={false}
            onPress={handleDayPress}
            onLongPress={handleDayLongPress}
          />
        );
      }

      rows.push(
        <View key={`week-${week}`} style={styles.weekRow}>
          {weekDays}
        </View>
      );
    }

    return <View style={styles.calendarGrid}>{rows}</View>;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {renderHeader()}
      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {renderWeekDays()}
        {renderCalendarGrid()}

        <View style={styles.legend}>
          <Text style={[styles.legendTitle, { color: colors.text }]}>Legend</Text>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.period }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>
                Period
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.fertile }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>
                Fertile
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.ovulation }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>
                Ovulation
              </Text>
            </View>
          </View>
        </View>
      </Animated.ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  header: {
    padding: spacing.md,
    paddingTop: spacing.xl,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  monthTitle: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  summaryCard: {
    marginTop: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: spacing.md,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: typography.sizes.sm,
    marginBottom: spacing.xs,
  },
  summaryValue: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
  },
  tipText: {
    fontSize: typography.sizes.xs,
    textAlign: 'center',
  },
  weekDaysRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  weekDayCell: {
    flex: 1,
    alignItems: 'center',
  },
  weekDayText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
  },
  calendarGrid: {
    paddingHorizontal: spacing.md,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  legend: {
    padding: spacing.md,
    marginTop: spacing.xl,
  },
  legendTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: typography.sizes.sm,
  },
});
