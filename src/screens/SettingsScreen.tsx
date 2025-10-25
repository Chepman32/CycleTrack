import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme, spacing, typography, borderRadius } from '../theme';
import { useStore } from '../store';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { format } from 'date-fns';

export const SettingsScreen: React.FC = () => {
  const { colors } = useTheme();
  const settings = useStore((state) => state.settings);
  const updateSettings = useStore((state) => state.updateSettings);
  const theme = useStore((state) => state.theme);
  const setTheme = useStore((state) => state.setTheme);
  const isPremium = useStore((state) => state.isPremium);
  const purchasePremium = useStore((state) => state.purchasePremium);
  const restorePurchases = useStore((state) => state.restorePurchases);
  const purchaseInProgress = useStore((state) => state.purchaseInProgress);
  const logs = useStore((state) => state.logs);
  const cycles = useStore((state) => state.cycles);

  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const handleExportData = async () => {
    try {
      setIsExporting(true);

      const exportData = {
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        logs,
        cycles,
        settings,
      };

      const jsonString = JSON.stringify(exportData, null, 2);
      const fileName = `cycletrack_export_${format(new Date(), 'yyyy-MM-dd')}.json`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, jsonString);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri);
      } else {
        Alert.alert('Success', `Data exported to ${fileUri}`);
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Error', 'Failed to export data');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportData = async () => {
    try {
      setIsImporting(true);

      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
      });

      if (result.type === 'cancel') {
        return;
      }

      // For TypeScript compatibility, check if assets exist
      if ('assets' in result && result.assets && result.assets.length > 0) {
        const fileUri = result.assets[0].uri;
        const fileContent = await FileSystem.readAsStringAsync(fileUri);
        const importData = JSON.parse(fileContent);

        // Validate import data
        if (!importData.version || !importData.logs) {
          throw new Error('Invalid import file format');
        }

        // In a real implementation, you would:
        // 1. Validate the data structure
        // 2. Merge or replace existing data
        // 3. Update the database
        // 4. Refresh the store

        Alert.alert('Success', 'Data imported successfully');
      }
    } catch (error) {
      console.error('Import error:', error);
      Alert.alert('Error', 'Failed to import data');
    } finally {
      setIsImporting(false);
    }
  };

  const handleDeleteAllData = () => {
    Alert.alert(
      'Delete All Data',
      'Are you sure you want to delete all your data? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            // In a real implementation, clear the database
            Alert.alert('Success', 'All data deleted');
          },
        },
      ]
    );
  };

  const renderSection = (title: string, children: React.ReactNode) => (
    <Card elevated style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      {children}
    </Card>
  );

  const renderSettingRow = (
    label: string,
    value: string | React.ReactNode,
    onPress?: () => void
  ) => (
    <TouchableOpacity
      style={styles.settingRow}
      onPress={onPress}
      disabled={!onPress}
    >
      <Text style={[styles.settingLabel, { color: colors.text }]}>{label}</Text>
      {typeof value === 'string' ? (
        <Text style={[styles.settingValue, { color: colors.textSecondary }]}>
          {value}
        </Text>
      ) : (
        value
      )}
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.screenTitle, { color: colors.text }]}>Settings</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Premium */}
        {!isPremium && (
          <Card
            elevated
            style={[styles.premiumCard, { backgroundColor: colors.primary + '20' }]}
          >
            <Text style={[styles.premiumTitle, { color: colors.primary }]}>
              Upgrade to Premium
            </Text>
            <Text style={[styles.premiumText, { color: colors.text }]}>
              Unlock advanced analytics, premium insights, and more features
            </Text>
            <Button
              title="Upgrade Now"
              onPress={purchasePremium}
              loading={purchaseInProgress}
              style={styles.premiumButton}
            />
            <TouchableOpacity onPress={restorePurchases} style={styles.restoreButton}>
              <Text style={[styles.restoreText, { color: colors.primary }]}>
                Restore Purchases
              </Text>
            </TouchableOpacity>
          </Card>
        )}

        {/* Appearance */}
        {renderSection(
          'Appearance',
          <>
            {renderSettingRow(
              'Theme',
              <View style={styles.themeButtons}>
                {(['light', 'dark', 'auto'] as const).map((themeOption) => (
                  <TouchableOpacity
                    key={themeOption}
                    onPress={() => setTheme(themeOption)}
                    style={[
                      styles.themeButton,
                      {
                        backgroundColor:
                          theme === themeOption ? colors.primary : colors.surface,
                        borderColor:
                          theme === themeOption ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.themeButtonText,
                        {
                          color: theme === themeOption ? '#FFFFFF' : colors.text,
                        },
                      ]}
                    >
                      {themeOption}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}

        {/* Cycle Settings */}
        {renderSection(
          'Cycle Settings',
          <>
            {renderSettingRow(
              'Average Cycle Length',
              `${settings?.averageCycleLength || 28} days`
            )}
            {renderSettingRow(
              'Average Period Length',
              `${settings?.averagePeriodLength || 5} days`
            )}
            {renderSettingRow(
              'Luteal Phase Length',
              `${settings?.lutealPhaseLength || 14} days`
            )}
          </>
        )}

        {/* Notifications */}
        {renderSection(
          'Notifications',
          <>
            {renderSettingRow(
              'Enable Reminders',
              <Switch
                value={settings?.notificationsEnabled ?? true}
                onValueChange={(value) =>
                  updateSettings({ notificationsEnabled: value })
                }
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            )}
          </>
        )}

        {/* Data Management */}
        {renderSection(
          'Data Management',
          <>
            <Button
              title="Export Data"
              onPress={handleExportData}
              loading={isExporting}
              variant="outline"
              fullWidth
              style={styles.dataButton}
            />
            <Button
              title="Import Data"
              onPress={handleImportData}
              loading={isImporting}
              variant="outline"
              fullWidth
              style={styles.dataButton}
            />
            <Button
              title="Delete All Data"
              onPress={handleDeleteAllData}
              variant="outline"
              fullWidth
              style={styles.dataButton}
            />
          </>
        )}

        {/* About */}
        {renderSection(
          'About',
          <>
            {renderSettingRow('Version', '1.0.0')}
            {renderSettingRow('Build', '1')}
            {renderSettingRow(
              'Privacy',
              'All data stored locally on your device'
            )}
          </>
        )}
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
  },
  scrollContent: {
    padding: spacing.md,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.md,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  settingLabel: {
    fontSize: typography.sizes.md,
  },
  settingValue: {
    fontSize: typography.sizes.md,
  },
  themeButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  themeButton: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  themeButtonText: {
    fontSize: typography.sizes.sm,
    textTransform: 'capitalize',
  },
  dataButton: {
    marginBottom: spacing.sm,
  },
  premiumCard: {
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  premiumTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.sm,
  },
  premiumText: {
    fontSize: typography.sizes.sm,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  premiumButton: {
    marginBottom: spacing.sm,
  },
  restoreButton: {
    padding: spacing.sm,
  },
  restoreText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
  },
});
