import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Canvas, Path, Circle, Text as SkiaText, useFont } from '@shopify/react-native-skia';
import { useTheme, spacing, typography } from '../theme';
import { useStore } from '../store';
import { Card } from '../components/Card';
import { differenceInDays, parseISO, format } from 'date-fns';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - spacing.md * 4;
const CHART_HEIGHT = 200;

export const AnalyticsScreen: React.FC = () => {
  const { colors } = useTheme();
  const logs = useStore((state) => state.logs);
  const cycles = useStore((state) => state.cycles);
  const isPremium = useStore((state) => state.isPremium);

  // Calculate cycle length trends
  const cycleLengths = useMemo(() => {
    return cycles
      .filter((c) => !c.predicted && c.length)
      .slice(0, 12)
      .reverse()
      .map((c) => c.length as number);
  }, [cycles]);

  // Calculate symptom frequency
  const symptomFrequency = useMemo(() => {
    const frequency: Record<string, number> = {};
    logs.forEach((log) => {
      log.symptoms.forEach((symptom) => {
        frequency[symptom.type] = (frequency[symptom.type] || 0) + 1;
      });
    });
    return Object.entries(frequency)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10);
  }, [logs]);

  // Calculate mood distribution
  const moodDistribution = useMemo(() => {
    const distribution: Record<string, number> = {};
    logs.forEach((log) => {
      if (log.mood) {
        distribution[log.mood] = (distribution[log.mood] || 0) + 1;
      }
    });
    return Object.entries(distribution);
  }, [logs]);

  const renderCycleLengthChart = () => {
    if (cycleLengths.length === 0) {
      return (
        <Card elevated style={styles.chartCard}>
          <Text style={[styles.chartTitle, { color: colors.text }]}>
            Cycle Length Trend
          </Text>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Not enough data yet. Track at least 2 complete cycles.
          </Text>
        </Card>
      );
    }

    const maxValue = Math.max(...cycleLengths);
    const minValue = Math.min(...cycleLengths);
    const range = maxValue - minValue || 1;
    const avgValue = cycleLengths.reduce((a, b) => a + b, 0) / cycleLengths.length;

    const points = cycleLengths.map((length, index) => {
      const x = (index / (cycleLengths.length - 1)) * CHART_WIDTH;
      const y = CHART_HEIGHT - ((length - minValue) / range) * (CHART_HEIGHT - 40);
      return { x, y, value: length };
    });

    // Create path for line chart
    const pathData = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

    return (
      <Card elevated style={styles.chartCard}>
        <Text style={[styles.chartTitle, { color: colors.text }]}>
          Cycle Length Trend
        </Text>
        <Text style={[styles.chartSubtitle, { color: colors.textSecondary }]}>
          Average: {avgValue.toFixed(1)} days
        </Text>

        <View style={styles.chartContainer}>
          <Canvas style={{ width: CHART_WIDTH, height: CHART_HEIGHT }}>
            <Path
              path={pathData}
              color={colors.primary}
              style="stroke"
              strokeWidth={3}
            />
            {points.map((point, index) => (
              <Circle
                key={index}
                cx={point.x}
                cy={point.y}
                r={4}
                color={colors.primary}
              />
            ))}
          </Canvas>
        </View>

        <View style={styles.chartLegend}>
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>
            Last {cycleLengths.length} cycles
          </Text>
        </View>
      </Card>
    );
  };

  const renderSymptomFrequency = () => {
    if (symptomFrequency.length === 0) {
      return null;
    }

    const maxFreq = symptomFrequency[0][1];

    return (
      <Card elevated style={styles.chartCard}>
        <Text style={[styles.chartTitle, { color: colors.text }]}>
          Most Common Symptoms
        </Text>

        <View style={styles.barChartContainer}>
          {symptomFrequency.map(([symptom, count]) => (
            <View key={symptom} style={styles.barRow}>
              <Text
                style={[styles.barLabel, { color: colors.text }]}
                numberOfLines={1}
              >
                {symptom.replace('_', ' ')}
              </Text>
              <View style={styles.barContainer}>
                <View
                  style={[
                    styles.bar,
                    {
                      width: `${(count / maxFreq) * 100}%`,
                      backgroundColor: colors.primary,
                    },
                  ]}
                />
                <Text style={[styles.barValue, { color: colors.text }]}>
                  {count}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </Card>
    );
  };

  const renderMoodDistribution = () => {
    if (moodDistribution.length === 0) {
      return null;
    }

    const total = moodDistribution.reduce((sum, [, count]) => sum + count, 0);

    return (
      <Card elevated style={styles.chartCard}>
        <Text style={[styles.chartTitle, { color: colors.text }]}>
          Mood Distribution
        </Text>

        <View style={styles.pieContainer}>
          {moodDistribution.map(([mood, count]) => (
            <View key={mood} style={styles.pieRow}>
              <View
                style={[styles.pieDot, { backgroundColor: colors.primary }]}
              />
              <Text style={[styles.pieLabel, { color: colors.text }]}>
                {mood}
              </Text>
              <Text style={[styles.pieValue, { color: colors.textSecondary }]}>
                {((count / total) * 100).toFixed(0)}%
              </Text>
            </View>
          ))}
        </View>
      </Card>
    );
  };

  const renderPremiumUpsell = () => {
    if (isPremium) return null;

    return (
      <Card elevated style={[styles.upsellCard, { backgroundColor: colors.primary + '20' }]}>
        <Text style={[styles.upsellTitle, { color: colors.primary }]}>
          Unlock Advanced Analytics
        </Text>
        <Text style={[styles.upsellText, { color: colors.text }]}>
          Get detailed correlation matrices, cycle predictions, and more with Premium
        </Text>
      </Card>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.screenTitle, { color: colors.text }]}>Analytics</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Track your patterns and trends
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {renderCycleLengthChart()}
        {renderSymptomFrequency()}
        {renderMoodDistribution()}
        {renderPremiumUpsell()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: spacing.md,
    paddingTop: spacing.xl,
  },
  screenTitle: {
    fontSize: typography.sizes.xxxl,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.sizes.md,
  },
  scrollContent: {
    padding: spacing.md,
  },
  chartCard: {
    marginBottom: spacing.md,
  },
  chartTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.xs,
  },
  chartSubtitle: {
    fontSize: typography.sizes.sm,
    marginBottom: spacing.md,
  },
  chartContainer: {
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  chartLegend: {
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  legendText: {
    fontSize: typography.sizes.xs,
  },
  emptyText: {
    fontSize: typography.sizes.sm,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
  barChartContainer: {
    marginTop: spacing.md,
  },
  barRow: {
    marginBottom: spacing.md,
  },
  barLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    marginBottom: spacing.xs,
    textTransform: 'capitalize',
  },
  barContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bar: {
    height: 24,
    borderRadius: 4,
    minWidth: 2,
  },
  barValue: {
    fontSize: typography.sizes.sm,
    marginLeft: spacing.sm,
    fontWeight: typography.weights.semibold,
  },
  pieContainer: {
    marginTop: spacing.md,
  },
  pieRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  pieDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.sm,
  },
  pieLabel: {
    flex: 1,
    fontSize: typography.sizes.sm,
    textTransform: 'capitalize',
  },
  pieValue: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },
  upsellCard: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  upsellTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.sm,
  },
  upsellText: {
    fontSize: typography.sizes.sm,
    textAlign: 'center',
  },
});
