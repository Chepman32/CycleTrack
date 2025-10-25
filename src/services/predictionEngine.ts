import { addDays, differenceInDays, parseISO, format } from 'date-fns';
import { DayLog, Cycle, CyclePrediction, FertileWindow, UserSettings } from '../types';

class PredictionEngine {
  /**
   * Calculate cycle predictions based on historical data and user settings
   */
  predictNextCycle(
    logs: DayLog[],
    cycles: Cycle[],
    settings: UserSettings
  ): CyclePrediction | null {
    // Get completed cycles (non-predicted cycles with period data)
    const completedCycles = this.getCompletedCycles(logs, cycles);

    if (completedCycles.length === 0 && !settings.lastPeriodStart) {
      return null;
    }

    // Calculate average cycle length from historical data
    const avgCycleLength = this.calculateAverageCycleLength(
      completedCycles,
      settings.averageCycleLength
    );

    // Calculate average period length
    const avgPeriodLength = this.calculateAveragePeriodLength(
      logs,
      settings.averagePeriodLength
    );

    // Get the last period start date
    const lastPeriodStart = this.getLastPeriodStart(logs, settings);
    if (!lastPeriodStart) {
      return null;
    }

    // Predict next period
    const nextPeriodStart = addDays(parseISO(lastPeriodStart), avgCycleLength);
    const nextPeriodEnd = addDays(nextPeriodStart, avgPeriodLength - 1);

    // Predict fertile window (typically 5-6 days before ovulation + day of ovulation)
    const lutealLength = settings.lutealPhaseLength || 14;
    const ovulationDate = addDays(nextPeriodStart, -lutealLength);
    const fertileWindowStart = addDays(ovulationDate, -5);
    const fertileWindowEnd = ovulationDate;

    const fertileWindow: FertileWindow = {
      start: format(fertileWindowStart, 'yyyy-MM-dd'),
      end: format(fertileWindowEnd, 'yyyy-MM-dd'),
      ovulationDate: format(ovulationDate, 'yyyy-MM-dd'),
    };

    // Calculate confidence based on data consistency
    const confidence = this.calculateConfidence(completedCycles, logs);

    return {
      nextPeriodStart: format(nextPeriodStart, 'yyyy-MM-dd'),
      nextPeriodEnd: format(nextPeriodEnd, 'yyyy-MM-dd'),
      fertileWindow,
      confidence,
    };
  }

  /**
   * Get completed cycles from logs and cycle records
   */
  private getCompletedCycles(logs: DayLog[], cycles: Cycle[]): Cycle[] {
    // Filter cycles that have both start and end dates and are not predicted
    const completedCycles = cycles.filter(
      (cycle) => cycle.endDate && !cycle.predicted && cycle.length
    );

    // If we don't have enough cycle records, try to construct them from logs
    if (completedCycles.length < 3) {
      const periodStarts = logs
        .filter((log) => log.period)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((log) => log.date);

      // Create cycles from consecutive period starts
      for (let i = 0; i < periodStarts.length - 1; i++) {
        const startDate = periodStarts[i];
        const endDate = periodStarts[i + 1];
        const length = differenceInDays(parseISO(endDate), parseISO(startDate));

        // Only add cycles within reasonable length (21-45 days)
        if (length >= 21 && length <= 45) {
          completedCycles.push({
            startDate,
            endDate,
            length,
            predicted: false,
          });
        }
      }
    }

    return completedCycles;
  }

  /**
   * Calculate average cycle length with user-specific adaptation
   */
  private calculateAverageCycleLength(
    cycles: Cycle[],
    defaultLength: number
  ): number {
    if (cycles.length === 0) {
      return defaultLength;
    }

    // Use recent cycles more heavily (weighted average)
    const recentCycles = cycles.slice(0, 6); // Last 6 cycles
    const weights = [3, 2.5, 2, 1.5, 1.2, 1]; // More weight to recent cycles

    let totalWeightedLength = 0;
    let totalWeight = 0;

    recentCycles.forEach((cycle, index) => {
      if (cycle.length) {
        const weight = weights[index] || 1;
        totalWeightedLength += cycle.length * weight;
        totalWeight += weight;
      }
    });

    if (totalWeight === 0) {
      return defaultLength;
    }

    const avgLength = Math.round(totalWeightedLength / totalWeight);

    // Ensure result is within reasonable bounds (21-45 days)
    return Math.max(21, Math.min(45, avgLength));
  }

  /**
   * Calculate average period length from logs
   */
  private calculateAveragePeriodLength(
    logs: DayLog[],
    defaultLength: number
  ): number {
    const periodLogs = logs.filter((log) => log.period);

    if (periodLogs.length === 0) {
      return defaultLength;
    }

    // Group consecutive period days
    const periodGroups: string[][] = [];
    let currentGroup: string[] = [];

    periodLogs
      .sort((a, b) => a.date.localeCompare(b.date))
      .forEach((log) => {
        if (currentGroup.length === 0) {
          currentGroup.push(log.date);
        } else {
          const lastDate = parseISO(currentGroup[currentGroup.length - 1]);
          const currentDate = parseISO(log.date);
          const dayDiff = differenceInDays(currentDate, lastDate);

          if (dayDiff === 1) {
            currentGroup.push(log.date);
          } else {
            if (currentGroup.length > 0) {
              periodGroups.push([...currentGroup]);
            }
            currentGroup = [log.date];
          }
        }
      });

    if (currentGroup.length > 0) {
      periodGroups.push(currentGroup);
    }

    // Calculate average length of period groups
    const recentGroups = periodGroups.slice(-6); // Last 6 periods
    if (recentGroups.length === 0) {
      return defaultLength;
    }

    const avgLength =
      recentGroups.reduce((sum, group) => sum + group.length, 0) /
      recentGroups.length;

    // Ensure result is within reasonable bounds (2-10 days)
    return Math.max(2, Math.min(10, Math.round(avgLength)));
  }

  /**
   * Get the most recent period start date
   */
  private getLastPeriodStart(
    logs: DayLog[],
    settings: UserSettings
  ): string | null {
    // Find most recent period day in logs
    const periodLogs = logs
      .filter((log) => log.period)
      .sort((a, b) => b.date.localeCompare(a.date));

    if (periodLogs.length > 0) {
      // Find the start of the most recent period group
      const recentPeriodStart = periodLogs[0].date;

      // Check if there are consecutive period days before this
      let startDate = recentPeriodStart;
      for (let i = 1; i < periodLogs.length; i++) {
        const prevDate = parseISO(periodLogs[i].date);
        const currentDate = parseISO(startDate);
        const dayDiff = differenceInDays(currentDate, prevDate);

        if (dayDiff === 1) {
          startDate = periodLogs[i].date;
        } else {
          break;
        }
      }

      return startDate;
    }

    // Fall back to settings
    return settings.lastPeriodStart || null;
  }

  /**
   * Calculate prediction confidence based on data consistency
   */
  private calculateConfidence(cycles: Cycle[], logs: DayLog[]): number {
    let confidence = 0.5; // Base confidence

    // Increase confidence with more cycle data
    if (cycles.length >= 3) {
      confidence += 0.1;
    }
    if (cycles.length >= 6) {
      confidence += 0.1;
    }
    if (cycles.length >= 12) {
      confidence += 0.1;
    }

    // Increase confidence with consistent cycle lengths
    if (cycles.length >= 3) {
      const lengths = cycles.slice(0, 6).map((c) => c.length).filter((l): l is number => l !== undefined);
      if (lengths.length >= 3) {
        const avg = lengths.reduce((sum, l) => sum + l, 0) / lengths.length;
        const variance =
          lengths.reduce((sum, l) => sum + Math.pow(l - avg, 2), 0) / lengths.length;
        const stdDev = Math.sqrt(variance);

        // Lower standard deviation = higher confidence
        if (stdDev < 2) {
          confidence += 0.15;
        } else if (stdDev < 4) {
          confidence += 0.05;
        }
      }
    }

    // Ensure confidence is between 0 and 1
    return Math.max(0, Math.min(1, confidence));
  }

  /**
   * Determine current cycle phase
   */
  getCurrentPhase(
    date: string,
    prediction: CyclePrediction | null,
    logs: DayLog[]
  ): 'menstrual' | 'follicular' | 'ovulation' | 'luteal' | 'unknown' {
    if (!prediction) {
      // Check if current date has period log
      const todayLog = logs.find((log) => log.date === date);
      if (todayLog?.period) {
        return 'menstrual';
      }
      return 'unknown';
    }

    const currentDate = parseISO(date);
    const nextPeriodStart = parseISO(prediction.nextPeriodStart);
    const ovulationDate = parseISO(prediction.fertileWindow.ovulationDate);
    const fertileStart = parseISO(prediction.fertileWindow.start);
    const fertileEnd = parseISO(prediction.fertileWindow.end);

    // Check if in menstrual phase (current period)
    const todayLog = logs.find((log) => log.date === date);
    if (todayLog?.period) {
      return 'menstrual';
    }

    // Check if approaching/at ovulation
    if (currentDate >= fertileStart && currentDate <= fertileEnd) {
      if (format(currentDate, 'yyyy-MM-dd') === format(ovulationDate, 'yyyy-MM-dd')) {
        return 'ovulation';
      }
      return 'follicular'; // Fertile window during follicular phase
    }

    // Check if in luteal phase
    if (currentDate > fertileEnd && currentDate < nextPeriodStart) {
      return 'luteal';
    }

    // Otherwise follicular
    return 'follicular';
  }

  /**
   * Calculate days until next period
   */
  getDaysUntilPeriod(currentDate: string, prediction: CyclePrediction | null): number | null {
    if (!prediction) {
      return null;
    }

    const today = parseISO(currentDate);
    const nextPeriod = parseISO(prediction.nextPeriodStart);

    return differenceInDays(nextPeriod, today);
  }

  /**
   * Check if date is in fertile window
   */
  isInFertileWindow(date: string, prediction: CyclePrediction | null): boolean {
    if (!prediction) {
      return false;
    }

    const checkDate = parseISO(date);
    const fertileStart = parseISO(prediction.fertileWindow.start);
    const fertileEnd = parseISO(prediction.fertileWindow.end);

    return checkDate >= fertileStart && checkDate <= fertileEnd;
  }
}

export default new PredictionEngine();
