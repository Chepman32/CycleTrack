# CycleTrack

> **Comprehensive offline-first menstrual health tracker** — Private, powerful, and fully functional without internet.

CycleTrack is a Flo-class period and ovulation tracking app built with React Native, featuring offline-first architecture, gesture-driven navigation, advanced animations, and local prediction algorithms.

## Features

### Core Functionality
- **Offline-First**: All tracking, predictions, and charts work without internet
- **Private & Secure**: Data stored locally on device using SQLite
- **Period Tracking**: Log flow levels, symptoms, moods, and vitals
- **Cycle Predictions**: AI-powered predictions for fertile window and next period
- **Advanced Analytics**: Charts and insights with Skia-rendered visualizations
- **Offline Articles**: Educational content library with full-text search

### Technical Highlights
- **React Native + Expo**: Cross-platform iOS and Android support
- **Reanimated 3**: Smooth 60fps animations and gesture-driven interactions
- **Skia**: Hardware-accelerated chart rendering
- **SQLite**: Local database with FTS (Full-Text Search)
- **Zustand**: Lightweight, performant state management
- **TypeScript**: Type-safe codebase

## Architecture

### Data Layer
```
┌─────────────────────────────────────────┐
│           SQLite Database               │
├─────────────────────────────────────────┤
│ • day_logs (period, symptoms, moods)    │
│ • cycles (historical + predictions)     │
│ • articles (with FTS)                   │
│ • reminders                             │
│ • settings (single row)                 │
└─────────────────────────────────────────┘
```

### State Management
```
┌─────────────────────────────────────────┐
│           Zustand Store                 │
├─────────────────────────────────────────┤
│ • calendar: month navigation, selection │
│ • logs: daily log CRUD operations       │
│ • predictions: cycle prediction engine  │
│ • insights: article search & filter     │
│ • iap: premium purchase flow            │
│ • ui: theme, modals, sheets             │
└─────────────────────────────────────────┘
```

### Prediction Engine
- Rolling averages with user-specific adaptation
- Weighted recent cycles for improved accuracy
- Luteal phase length for ovulation calculation
- Confidence scoring based on data consistency

## Project Structure

```
CycleTrack/
├── src/
│   ├── components/         # Reusable UI components
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── IconButton.tsx
│   │   ├── TextInput.tsx
│   │   ├── DayCell.tsx
│   │   └── BottomSheet.tsx
│   ├── screens/           # Main app screens
│   │   ├── OnboardingScreen.tsx
│   │   ├── CalendarScreen.tsx
│   │   ├── DailyLogScreen.tsx
│   │   ├── InsightsScreen.tsx
│   │   ├── AnalyticsScreen.tsx
│   │   └── SettingsScreen.tsx
│   ├── services/          # Business logic
│   │   ├── database.ts
│   │   └── predictionEngine.ts
│   ├── store/             # Zustand state management
│   │   └── index.ts
│   ├── theme/             # Design tokens and theming
│   │   ├── colors.ts
│   │   └── index.ts
│   ├── types/             # TypeScript definitions
│   │   └── index.ts
│   └── navigation/        # Navigation configuration
│       └── index.tsx
├── App.tsx               # App entry point
├── package.json
└── tsconfig.json
```

## Screens

### 1. Calendar (Home)
- Month grid with gesture-based navigation
- Day cells with period/fertile/ovulation indicators
- Summary card: cycle day, days until period, phase
- Long-press to quick-mark period days
- Pull-to-refresh predictions

### 2. Daily Log (Modal Sheet)
- Drag-to-dismiss bottom sheet
- Period toggle with flow level selector
- Multi-select symptom chips (12 types)
- Mood selector (8 moods)
- Vitals: weight, basal body temperature
- Notes field with autosave

### 3. Insights
- Offline article library
- Category filtering (Education, Fertility, Health, Wellness)
- Full-text search with SQLite FTS
- Premium content with IAP upsell
- Article detail view

### 4. Analytics
- Cycle length trend chart (Skia line chart)
- Symptom frequency bar chart
- Mood distribution pie chart
- Premium analytics upsell

### 5. Settings
- Theme selector (Light, Dark, Auto)
- Cycle settings configuration
- Notification preferences
- Data export/import (JSON)
- Premium purchase & restore

### 6. Onboarding
- Multi-step wizard with animated progress
- Collect: cycle length, period length, last period date
- Skip option for quick start

## Key Technologies

### Animation & Gestures
- **Reanimated 3**: Worklet-based animations running on UI thread
- **Gesture Handler**: Pan, pinch, long-press interactions
- **Spring Physics**: Natural motion with configurable stiffness/damping
- **Haptic Feedback**: Light, medium, heavy impact feedback

### Data Visualization
- **Skia**: Path rendering for line charts
- **Canvas API**: Circle markers, bar charts
- **Animated Charts**: Draw-in animations with interpolation

### Performance
- **VirtualizedList**: Efficient rendering for large datasets
- **Memoization**: useMemo for expensive calculations
- **Selectors**: Zustand selectors for derived state
- **Worklets**: Reanimated worklets for 60fps animations

## Development

### Prerequisites
- Node.js 18+
- npm or yarn
- Expo CLI
- iOS Simulator (Mac) or Android Emulator

### Setup
```bash
# Install dependencies
npm install

# Start development server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android
```

### Type Checking
```bash
npm run type-check
```

### Linting
```bash
npm run lint
```

## Data Schema

### DayLog
```typescript
{
  id: number;
  date: string; // ISO date YYYY-MM-DD
  period: boolean;
  flow?: 'none' | 'spotting' | 'light' | 'medium' | 'heavy';
  symptoms: { type: string; severity: string }[];
  mood?: string;
  weight?: number;
  bbt?: number;
  notes?: string;
}
```

### Cycle
```typescript
{
  id: number;
  startDate: string;
  endDate?: string;
  length?: number;
  predicted: boolean;
  prediction?: {
    nextPeriodStart: string;
    nextPeriodEnd: string;
    fertileWindow: {
      start: string;
      end: string;
      ovulationDate: string;
    };
    confidence: number;
  };
}
```

## Offline Guarantees

✅ **All tracking works offline**
✅ **All predictions calculated locally**
✅ **All charts render without internet**
✅ **All articles available offline**
✅ **No telemetry or analytics**
✅ **No background network tasks**

## Privacy

- **Zero cloud storage**: All data stays on device
- **No accounts required**: No email, no passwords
- **No tracking**: No analytics, no telemetry
- **Local predictions**: No server-side computation
- **Export control**: User owns their data (JSON export)

## In-App Purchases

### Premium Features
- Advanced analytics (correlation matrices, pattern detection)
- Premium insights library (nutrition, advanced tracking)
- Custom chart exports
- Priority support

### Implementation
- Expo In-App Purchases API
- Local receipt validation
- Restore purchases support
- Graceful degradation for free tier

## Future Enhancements

- [ ] Custom reminders with local notifications
- [ ] Medication/supplement tracking
- [ ] Water intake logging
- [ ] Sleep quality tracking
- [ ] Partner sharing (local only, via QR code)
- [ ] Additional chart types (heatmaps, scatter plots)
- [ ] Data insights AI (on-device ML)
- [ ] Accessibility improvements (VoiceOver, TalkBack)
- [ ] Widget support (iOS/Android)
- [ ] Apple Health / Google Fit integration

## License

MIT License - See LICENSE file for details

## Contributing

Contributions welcome! Please read CONTRIBUTING.md for guidelines.

## Support

For issues or questions, please open a GitHub issue.

---

Built with ❤️ using React Native, Expo, Reanimated, and Skia
