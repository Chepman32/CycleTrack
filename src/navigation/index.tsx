import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { useTheme } from '../theme';
import { useStore } from '../store';

// Screens
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { CalendarScreen } from '../screens/CalendarScreen';
import { InsightsScreen } from '../screens/InsightsScreen';
import { AnalyticsScreen } from '../screens/AnalyticsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { DailyLogScreen } from '../screens/DailyLogScreen';
import { BottomSheet } from '../components/BottomSheet';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const TabNavigator = () => {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
      }}
    >
      <Tab.Screen
        name="Calendar"
        component={CalendarScreen}
        options={{
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 24, color }}>📅</Text>,
        }}
      />
      <Tab.Screen
        name="Insights"
        component={InsightsScreen}
        options={{
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 24, color }}>💡</Text>,
        }}
      />
      <Tab.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 24, color }}>📊</Text>,
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 24, color }}>⚙️</Text>,
        }}
      />
    </Tab.Navigator>
  );
};

export const Navigation = () => {
  const { colors } = useTheme();
  const settings = useStore((state) => state.settings);
  const dailyLogSheetVisible = useStore((state) => state.dailyLogSheetVisible);
  const dailyLogDate = useStore((state) => state.dailyLogDate);
  const hideDailyLogSheet = useStore((state) => state.hideDailyLogSheet);

  const showOnboarding = settings && !settings.onboardingCompleted;

  return (
    <>
      <NavigationContainer
        theme={{
          dark: false,
          colors: {
            primary: colors.primary,
            background: colors.background,
            card: colors.surface,
            text: colors.text,
            border: colors.border,
            notification: colors.primary,
          },
        }}
      >
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
          }}
        >
          {showOnboarding ? (
            <Stack.Screen name="Onboarding">
              {(props) => (
                <OnboardingScreen
                  {...props}
                  onComplete={() => {
                    // Navigation will update automatically when settings change
                  }}
                />
              )}
            </Stack.Screen>
          ) : (
            <Stack.Screen name="MainTabs" component={TabNavigator} />
          )}
        </Stack.Navigator>
      </NavigationContainer>

      {/* Daily Log Bottom Sheet */}
      <BottomSheet
        visible={dailyLogSheetVisible && !!dailyLogDate}
        onClose={hideDailyLogSheet}
      >
        {dailyLogDate && (
          <DailyLogScreen date={dailyLogDate} onClose={hideDailyLogSheet} />
        )}
      </BottomSheet>
    </>
  );
};
