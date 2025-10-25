import { create } from 'zustand';
import {
  DayLog,
  Cycle,
  Article,
  Reminder,
  UserSettings,
  CyclePrediction,
} from '../types';
import database from '../services/database';
import predictionEngine from '../services/predictionEngine';
import { format } from 'date-fns';

// Calendar slice interface
interface CalendarState {
  currentMonth: Date;
  selectedDate: string | null;
  setCurrentMonth: (date: Date) => void;
  setSelectedDate: (date: string | null) => void;
  goToToday: () => void;
}

// Logs slice interface
interface LogsState {
  logs: DayLog[];
  loadLogs: () => Promise<void>;
  saveLog: (log: DayLog) => Promise<void>;
  getLogForDate: (date: string) => DayLog | null;
  getLogsInRange: (startDate: string, endDate: string) => Promise<DayLog[]>;
}

// Predictions slice interface
interface PredictionsState {
  cycles: Cycle[];
  currentPrediction: CyclePrediction | null;
  loadCycles: () => Promise<void>;
  saveCycle: (cycle: Cycle) => Promise<void>;
  updatePrediction: () => Promise<void>;
  getDaysUntilPeriod: () => number | null;
  getCurrentPhase: () => string;
  isInFertileWindow: (date: string) => boolean;
}

// Insights slice interface
interface InsightsState {
  articles: Article[];
  loadArticles: () => Promise<void>;
  searchArticles: (query: string) => Promise<Article[]>;
  getArticlesByCategory: (category: string) => Promise<Article[]>;
}

// IAP slice interface
interface IAPState {
  isPremium: boolean;
  purchaseInProgress: boolean;
  setPremium: (premium: boolean) => void;
  purchasePremium: () => Promise<void>;
  restorePurchases: () => Promise<void>;
}

// UI slice interface
interface UIState {
  theme: 'light' | 'dark' | 'auto';
  dailyLogSheetVisible: boolean;
  dailyLogDate: string | null;
  setTheme: (theme: 'light' | 'dark' | 'auto') => void;
  showDailyLogSheet: (date: string) => void;
  hideDailyLogSheet: () => void;
}

// Settings slice interface
interface SettingsState {
  settings: UserSettings | null;
  loadSettings: () => Promise<void>;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
}

// Combined store interface
interface AppState
  extends CalendarState,
    LogsState,
    PredictionsState,
    InsightsState,
    IAPState,
    UIState,
    SettingsState {
  initialize: () => Promise<void>;
}

// Create the store
export const useStore = create<AppState>((set, get) => ({
  // Calendar slice
  currentMonth: new Date(),
  selectedDate: null,
  setCurrentMonth: (date: Date) => set({ currentMonth: date }),
  setSelectedDate: (date: string | null) => set({ selectedDate: date }),
  goToToday: () => {
    const today = new Date();
    set({
      currentMonth: today,
      selectedDate: format(today, 'yyyy-MM-dd'),
    });
  },

  // Logs slice
  logs: [],
  loadLogs: async () => {
    const logs = await database.getAllDayLogs();
    set({ logs });
  },
  saveLog: async (log: DayLog) => {
    await database.saveDayLog(log);
    await get().loadLogs();
    await get().updatePrediction();

    // Update settings if this is a period day
    if (log.period) {
      const settings = get().settings;
      if (settings) {
        // Find if this is the start of a new period
        const recentLogs = get().logs
          .filter((l) => l.period)
          .sort((a, b) => b.date.localeCompare(a.date));

        if (recentLogs.length > 0 && recentLogs[0].date === log.date) {
          await get().updateSettings({ lastPeriodStart: log.date });
        }
      }
    }
  },
  getLogForDate: (date: string) => {
    return get().logs.find((log) => log.date === date) || null;
  },
  getLogsInRange: async (startDate: string, endDate: string) => {
    return await database.getDayLogsInRange(startDate, endDate);
  },

  // Predictions slice
  cycles: [],
  currentPrediction: null,
  loadCycles: async () => {
    const cycles = await database.getAllCycles();
    set({ cycles });
  },
  saveCycle: async (cycle: Cycle) => {
    await database.saveCycle(cycle);
    await get().loadCycles();
  },
  updatePrediction: async () => {
    const { logs, cycles, settings } = get();
    if (!settings) return;

    const prediction = predictionEngine.predictNextCycle(logs, cycles, settings);
    set({ currentPrediction: prediction });

    // Save prediction as a predicted cycle if we don't have one already
    if (prediction) {
      const existingPredictedCycle = cycles.find((c) => c.predicted);
      if (!existingPredictedCycle) {
        await get().saveCycle({
          startDate: prediction.nextPeriodStart,
          predicted: true,
          prediction,
        });
      }
    }
  },
  getDaysUntilPeriod: () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const prediction = get().currentPrediction;
    return predictionEngine.getDaysUntilPeriod(today, prediction);
  },
  getCurrentPhase: () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const prediction = get().currentPrediction;
    const logs = get().logs;
    return predictionEngine.getCurrentPhase(today, prediction, logs);
  },
  isInFertileWindow: (date: string) => {
    const prediction = get().currentPrediction;
    return predictionEngine.isInFertileWindow(date, prediction);
  },

  // Insights slice
  articles: [],
  loadArticles: async () => {
    // Since articles are seeded, we can load all or by category
    const articles = await database.searchArticles(''); // Get all
    set({ articles });
  },
  searchArticles: async (query: string) => {
    return await database.searchArticles(query);
  },
  getArticlesByCategory: async (category: string) => {
    return await database.getArticlesByCategory(category);
  },

  // IAP slice
  isPremium: false,
  purchaseInProgress: false,
  setPremium: (premium: boolean) => {
    set({ isPremium: premium });
    get().updateSettings({ isPremium: premium });
  },
  purchasePremium: async () => {
    set({ purchaseInProgress: true });
    try {
      // IAP purchase logic would go here
      // For now, simulate a purchase
      await new Promise((resolve) => setTimeout(resolve, 1000));
      get().setPremium(true);
    } finally {
      set({ purchaseInProgress: false });
    }
  },
  restorePurchases: async () => {
    set({ purchaseInProgress: true });
    try {
      // IAP restore logic would go here
      await new Promise((resolve) => setTimeout(resolve, 500));
      // Check if user has premium and restore
    } finally {
      set({ purchaseInProgress: false });
    }
  },

  // UI slice
  theme: 'auto',
  dailyLogSheetVisible: false,
  dailyLogDate: null,
  setTheme: (theme: 'light' | 'dark' | 'auto') => {
    set({ theme });
    get().updateSettings({ theme });
  },
  showDailyLogSheet: (date: string) => {
    set({ dailyLogSheetVisible: true, dailyLogDate: date });
  },
  hideDailyLogSheet: () => {
    set({ dailyLogSheetVisible: false, dailyLogDate: null });
  },

  // Settings slice
  settings: null,
  loadSettings: async () => {
    const settings = await database.getSettings();
    set({
      settings,
      theme: settings.theme,
      isPremium: settings.isPremium,
    });
  },
  updateSettings: async (newSettings: Partial<UserSettings>) => {
    await database.updateSettings(newSettings);
    await get().loadSettings();

    // Update predictions if cycle-related settings changed
    if (
      newSettings.averageCycleLength ||
      newSettings.averagePeriodLength ||
      newSettings.lutealPhaseLength ||
      newSettings.lastPeriodStart
    ) {
      await get().updatePrediction();
    }
  },

  // Initialize function
  initialize: async () => {
    await database.init();
    await get().loadSettings();
    await get().loadLogs();
    await get().loadCycles();
    await get().loadArticles();
    await get().updatePrediction();
  },
}));

// Selectors
export const selectCurrentMonthLogs = (state: AppState) =>
  state.logs.filter((log) => {
    const logDate = new Date(log.date);
    const currentMonth = state.currentMonth;
    return (
      logDate.getMonth() === currentMonth.getMonth() &&
      logDate.getFullYear() === currentMonth.getFullYear()
    );
  });

export const selectPeriodDays = (state: AppState) =>
  state.logs.filter((log) => log.period).map((log) => log.date);

export const selectFertileDays = (state: AppState) => {
  if (!state.currentPrediction) return [];

  const fertileDays: string[] = [];
  const start = new Date(state.currentPrediction.fertileWindow.start);
  const end = new Date(state.currentPrediction.fertileWindow.end);

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    fertileDays.push(format(d, 'yyyy-MM-dd'));
  }

  return fertileDays;
};

export const selectOvulationDate = (state: AppState) =>
  state.currentPrediction?.fertileWindow.ovulationDate || null;

export const selectNextPeriodDate = (state: AppState) =>
  state.currentPrediction?.nextPeriodStart || null;

export const selectCycleDay = (state: AppState) => {
  const prediction = state.currentPrediction;
  if (!prediction) return null;

  const periodLogs = state.logs
    .filter((log) => log.period)
    .sort((a, b) => b.date.localeCompare(a.date));

  if (periodLogs.length === 0) return null;

  const lastPeriodStart = new Date(periodLogs[0].date);
  const today = new Date();
  const daysSinceStart = Math.floor(
    (today.getTime() - lastPeriodStart.getTime()) / (1000 * 60 * 60 * 24)
  );

  return daysSinceStart + 1;
};
