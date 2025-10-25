import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { format, subDays } from 'date-fns';
import { useTheme, spacing, typography, borderRadius } from '../theme';
import { useStore } from '../store';
import { Button } from '../components/Button';
import { TextInput } from '../components/TextInput';
import { Card } from '../components/Card';

const { width } = Dimensions.get('window');

interface OnboardingScreenProps {
  onComplete: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const { colors } = useTheme();
  const updateSettings = useStore((state) => state.updateSettings);

  const [step, setStep] = useState(0);
  const [cycleLength, setCycleLength] = useState('28');
  const [periodLength, setPeriodLength] = useState('5');
  const [lastPeriodDate, setLastPeriodDate] = useState(
    format(subDays(new Date(), 14), 'yyyy-MM-dd')
  );

  const progress = useSharedValue(0);

  const steps = [
    {
      title: 'Welcome to CycleTrack',
      subtitle: 'Your private, offline menstrual health companion',
      illustration: '🌸',
    },
    {
      title: 'Track Your Cycle',
      subtitle: 'Log periods, symptoms, moods, and vitals—all stored locally on your device',
      illustration: '📅',
    },
    {
      title: 'Get Predictions',
      subtitle: 'AI-powered predictions for your fertile window and next period',
      illustration: '🔮',
    },
    {
      title: 'Let\'s Get Started',
      subtitle: 'Tell us a bit about your cycle to get personalized predictions',
      illustration: '✨',
    },
  ];

  const handleNext = async () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
      progress.value = withSpring((step + 1) / (steps.length - 1));
    } else {
      // Save settings and complete onboarding
      await updateSettings({
        averageCycleLength: parseInt(cycleLength) || 28,
        averagePeriodLength: parseInt(periodLength) || 5,
        lastPeriodStart: lastPeriodDate,
        onboardingCompleted: true,
      });
      onComplete();
    }
  };

  const handleSkip = async () => {
    await updateSettings({
      onboardingCompleted: true,
    });
    onComplete();
  };

  const progressBarStyle = useAnimatedStyle(() => ({
    width: interpolate(
      progress.value,
      [0, 1],
      [0, width - spacing.md * 4],
      Extrapolate.CLAMP
    ),
  }));

  const renderStep = () => {
    const currentStep = steps[step];

    if (step < steps.length - 1) {
      return (
        <View style={styles.stepContainer}>
          <Text style={styles.illustration}>{currentStep.illustration}</Text>
          <Text style={[styles.title, { color: colors.text }]}>
            {currentStep.title}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {currentStep.subtitle}
          </Text>
        </View>
      );
    }

    // Setup form
    return (
      <View style={styles.formContainer}>
        <Text style={styles.illustration}>{currentStep.illustration}</Text>
        <Text style={[styles.title, { color: colors.text }]}>
          {currentStep.title}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {currentStep.subtitle}
        </Text>

        <Card elevated style={styles.formCard}>
          <TextInput
            label="Average Cycle Length (days)"
            value={cycleLength}
            onChangeText={setCycleLength}
            keyboardType="number-pad"
            placeholder="28"
          />

          <TextInput
            label="Average Period Length (days)"
            value={periodLength}
            onChangeText={setPeriodLength}
            keyboardType="number-pad"
            placeholder="5"
            containerStyle={{ marginTop: spacing.md }}
          />

          <TextInput
            label="Last Period Start Date"
            value={lastPeriodDate}
            onChangeText={setLastPeriodDate}
            placeholder="YYYY-MM-DD"
            containerStyle={{ marginTop: spacing.md }}
          />

          <Text style={[styles.helperText, { color: colors.textTertiary }]}>
            You can always update these values later in Settings
          </Text>
        </Card>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Progress Bar */}
      <View style={[styles.progressBarContainer, { backgroundColor: colors.surface }]}>
        <Animated.View
          style={[
            styles.progressBar,
            progressBarStyle,
            { backgroundColor: colors.primary },
          ]}
        />
      </View>

      {/* Content */}
      <View style={styles.content}>
        {renderStep()}
      </View>

      {/* Buttons */}
      <View style={styles.buttonContainer}>
        <Button
          title={step === steps.length - 1 ? 'Get Started' : 'Next'}
          onPress={handleNext}
          fullWidth
          accessibilityLabel={step === steps.length - 1 ? 'Complete onboarding' : 'Next step'}
        />

        {step < steps.length - 1 && (
          <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
            <Text style={[styles.skipText, { color: colors.textSecondary }]}>
              Skip
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressBarContainer: {
    height: 4,
    marginHorizontal: spacing.md * 2,
    marginTop: spacing.xl,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.md * 2,
  },
  stepContainer: {
    alignItems: 'center',
  },
  formContainer: {
    alignItems: 'center',
  },
  illustration: {
    fontSize: 80,
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: typography.sizes.xxxl,
    fontWeight: typography.weights.bold,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  subtitle: {
    fontSize: typography.sizes.md,
    textAlign: 'center',
    lineHeight: typography.sizes.md * typography.lineHeights.relaxed,
  },
  formCard: {
    width: '100%',
    marginTop: spacing.xl,
  },
  helperText: {
    fontSize: typography.sizes.xs,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  buttonContainer: {
    paddingHorizontal: spacing.md * 2,
    paddingBottom: spacing.xl,
  },
  skipButton: {
    alignItems: 'center',
    marginTop: spacing.md,
    padding: spacing.sm,
  },
  skipText: {
    fontSize: typography.sizes.md,
  },
});
