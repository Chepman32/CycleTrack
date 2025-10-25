// Core data types for CycleTrack

export type FlowLevel = 'none' | 'spotting' | 'light' | 'medium' | 'heavy';

export type SymptomType =
  | 'cramps'
  | 'headache'
  | 'acne'
  | 'tender_breasts'
  | 'bloating'
  | 'fatigue'
  | 'nausea'
  | 'backache'
  | 'insomnia'
  | 'diarrhea'
  | 'constipation'
  | 'food_cravings';

export type SymptomSeverity = 'mild' | 'moderate' | 'severe';

export interface Symptom {
  type: SymptomType;
  severity: SymptomSeverity;
}

export type MoodType =
  | 'happy'
  | 'sad'
  | 'anxious'
  | 'irritable'
  | 'calm'
  | 'energetic'
  | 'stressed'
  | 'depressed';

export interface DayLog {
  id?: number;
  date: string; // ISO date string YYYY-MM-DD
  period: boolean;
  flow?: FlowLevel;
  symptoms: Symptom[];
  mood?: MoodType;
  weight?: number;
  bbt?: number; // Basal body temperature
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface FertileWindow {
  start: string; // ISO date string
  end: string;
  ovulationDate: string;
}

export interface CyclePrediction {
  nextPeriodStart: string;
  nextPeriodEnd: string;
  fertileWindow: FertileWindow;
  confidence: number; // 0-1
}

export interface Cycle {
  id?: number;
  startDate: string;
  endDate?: string;
  length?: number;
  predicted: boolean;
  prediction?: CyclePrediction;
  createdAt?: string;
  updatedAt?: string;
}

export interface Article {
  id: number;
  title: string;
  body: string;
  category: string;
  premium: boolean;
  tags: string[];
  createdAt: string;
}

export type ReminderType =
  | 'period_start'
  | 'fertile_window'
  | 'ovulation'
  | 'daily_log'
  | 'custom';

export interface Reminder {
  id?: number;
  type: ReminderType;
  title: string;
  body: string;
  schedule: string; // Time in HH:mm format
  enabled: boolean;
  daysAdvance?: number; // For prediction-based reminders
  createdAt?: string;
  updatedAt?: string;
}

export interface UserSettings {
  averageCycleLength: number;
  averagePeriodLength: number;
  lutealPhaseLength: number;
  lastPeriodStart?: string;
  theme: 'light' | 'dark' | 'auto';
  notificationsEnabled: boolean;
  isPremium: boolean;
  onboardingCompleted: boolean;
}

// Component prop types
export type PropType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'enum'
  | 'color'
  | 'length'
  | 'icon'
  | 'imageUri';

export type GestureType =
  | 'tap'
  | 'doubleTap'
  | 'longPress'
  | 'pan'
  | 'pinch'
  | 'drag'
  | 'swipe'
  | 'edgeSwipe'
  | 'fling'
  | 'hover'
  | 'scroll'
  | 'hold';

export interface ComponentSpec {
  id: string;
  purpose: string;
  props: Record<string, PropType>;
  gestures: GestureType[];
  animations: string[];
  accessibilityLabel?: string;
}

// Navigation types
export type RootStackParamList = {
  Onboarding: undefined;
  MainTabs: undefined;
  DailyLog: { date: string };
};

export type MainTabParamList = {
  Calendar: undefined;
  Insights: undefined;
  Analytics: undefined;
  Settings: undefined;
};

// Export/Import types
export interface ExportData {
  version: string;
  exportedAt: string;
  logs: DayLog[];
  cycles: Cycle[];
  settings: UserSettings;
  reminders: Reminder[];
}
