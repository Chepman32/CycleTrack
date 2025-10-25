import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { format } from 'date-fns';
import { useTheme, spacing, typography, borderRadius } from '../theme';
import { useStore } from '../store';
import { DayLog, FlowLevel, SymptomType, MoodType, Symptom } from '../types';
import { Button } from '../components/Button';
import { TextInput } from '../components/TextInput';
import { Card } from '../components/Card';
import * as Haptics from 'expo-haptics';

const FLOW_LEVELS: FlowLevel[] = ['none', 'spotting', 'light', 'medium', 'heavy'];

const SYMPTOMS: { type: SymptomType; label: string; icon: string }[] = [
  { type: 'cramps', label: 'Cramps', icon: '🤕' },
  { type: 'headache', label: 'Headache', icon: '🤕' },
  { type: 'acne', label: 'Acne', icon: '😔' },
  { type: 'tender_breasts', label: 'Tender Breasts', icon: '💔' },
  { type: 'bloating', label: 'Bloating', icon: '🫃' },
  { type: 'fatigue', label: 'Fatigue', icon: '😴' },
  { type: 'nausea', label: 'Nausea', icon: '🤢' },
  { type: 'backache', label: 'Backache', icon: '🦴' },
  { type: 'insomnia', label: 'Insomnia', icon: '😵' },
  { type: 'diarrhea', label: 'Diarrhea', icon: '🚽' },
  { type: 'constipation', label: 'Constipation', icon: '😣' },
  { type: 'food_cravings', label: 'Food Cravings', icon: '🍕' },
];

const MOODS: { type: MoodType; label: string; icon: string }[] = [
  { type: 'happy', label: 'Happy', icon: '😊' },
  { type: 'sad', label: 'Sad', icon: '😢' },
  { type: 'anxious', label: 'Anxious', icon: '😰' },
  { type: 'irritable', label: 'Irritable', icon: '😤' },
  { type: 'calm', label: 'Calm', icon: '😌' },
  { type: 'energetic', label: 'Energetic', icon: '⚡' },
  { type: 'stressed', label: 'Stressed', icon: '😫' },
  { type: 'depressed', label: 'Depressed', icon: '😔' },
];

interface DailyLogScreenProps {
  date: string;
  onClose: () => void;
}

export const DailyLogScreen: React.FC<DailyLogScreenProps> = ({ date, onClose }) => {
  const { colors } = useTheme();
  const saveLog = useStore((state) => state.saveLog);
  const getLogForDate = useStore((state) => state.getLogForDate);

  const existingLog = getLogForDate(date);

  const [period, setPeriod] = useState(existingLog?.period || false);
  const [flow, setFlow] = useState<FlowLevel>(existingLog?.flow || 'none');
  const [symptoms, setSymptoms] = useState<Symptom[]>(existingLog?.symptoms || []);
  const [mood, setMood] = useState<MoodType | undefined>(existingLog?.mood);
  const [weight, setWeight] = useState(existingLog?.weight?.toString() || '');
  const [bbt, setBbt] = useState(existingLog?.bbt?.toString() || '');
  const [notes, setNotes] = useState(existingLog?.notes || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSymptomToggle = (symptomType: SymptomType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const existing = symptoms.find((s) => s.type === symptomType);
    if (existing) {
      setSymptoms(symptoms.filter((s) => s.type !== symptomType));
    } else {
      setSymptoms([...symptoms, { type: symptomType, severity: 'moderate' }]);
    }
  };

  const handleMoodSelect = (moodType: MoodType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setMood(mood === moodType ? undefined : moodType);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const log: DayLog = {
        date,
        period,
        flow: period ? flow : undefined,
        symptoms,
        mood,
        weight: weight ? parseFloat(weight) : undefined,
        bbt: bbt ? parseFloat(bbt) : undefined,
        notes,
      };

      await saveLog(log);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    } catch (error) {
      console.error('Error saving log:', error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          {format(new Date(date), 'EEEE, MMMM d')}
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Period Toggle */}
        <Card elevated style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Period</Text>
            <Switch
              value={period}
              onValueChange={(value) => {
                setPeriod(value);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          {period && (
            <View style={styles.flowContainer}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Flow Level
              </Text>
              <View style={styles.flowButtons}>
                {FLOW_LEVELS.filter((f) => f !== 'none').map((flowLevel) => (
                  <TouchableOpacity
                    key={flowLevel}
                    onPress={() => {
                      setFlow(flowLevel);
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                    style={[
                      styles.flowButton,
                      {
                        backgroundColor:
                          flow === flowLevel ? colors.primary : colors.surface,
                        borderColor: flow === flowLevel ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.flowButtonText,
                        {
                          color: flow === flowLevel ? '#FFFFFF' : colors.text,
                        },
                      ]}
                    >
                      {flowLevel}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </Card>

        {/* Symptoms */}
        <Card elevated style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Symptoms</Text>
          <View style={styles.chipGrid}>
            {SYMPTOMS.map((symptom) => {
              const isSelected = symptoms.some((s) => s.type === symptom.type);
              return (
                <TouchableOpacity
                  key={symptom.type}
                  onPress={() => handleSymptomToggle(symptom.type)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={styles.chipIcon}>{symptom.icon}</Text>
                  <Text
                    style={[
                      styles.chipText,
                      { color: isSelected ? '#FFFFFF' : colors.text },
                    ]}
                  >
                    {symptom.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        {/* Mood */}
        <Card elevated style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Mood</Text>
          <View style={styles.chipGrid}>
            {MOODS.map((moodItem) => {
              const isSelected = mood === moodItem.type;
              return (
                <TouchableOpacity
                  key={moodItem.type}
                  onPress={() => handleMoodSelect(moodItem.type)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={styles.chipIcon}>{moodItem.icon}</Text>
                  <Text
                    style={[
                      styles.chipText,
                      { color: isSelected ? '#FFFFFF' : colors.text },
                    ]}
                  >
                    {moodItem.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        {/* Vitals */}
        <Card elevated style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Vitals</Text>
          <View style={styles.vitalsRow}>
            <TextInput
              label="Weight (kg)"
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              placeholder="65.5"
              containerStyle={styles.vitalInput}
            />
            <TextInput
              label="BBT (°C)"
              value={bbt}
              onChangeText={setBbt}
              keyboardType="decimal-pad"
              placeholder="36.5"
              containerStyle={styles.vitalInput}
            />
          </View>
        </Card>

        {/* Notes */}
        <Card elevated style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Notes</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Add any notes about today..."
            multiline
            numberOfLines={4}
            style={{ height: 100 }}
          />
        </Card>

        <Button
          title="Save Log"
          onPress={handleSave}
          loading={isSaving}
          fullWidth
          accessibilityLabel="Save daily log"
        />

        <View style={{ height: spacing.xl }} />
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
    paddingTop: spacing.sm,
  },
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingTop: spacing.sm,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.md,
  },
  label: {
    fontSize: typography.sizes.sm,
    marginBottom: spacing.sm,
  },
  flowContainer: {
    marginTop: spacing.md,
  },
  flowButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  flowButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  flowButtonText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    textTransform: 'capitalize',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    gap: spacing.xs,
  },
  chipIcon: {
    fontSize: typography.sizes.md,
  },
  chipText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
  },
  vitalsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  vitalInput: {
    flex: 1,
  },
});
