import * as SQLite from 'expo-sqlite';
import { DayLog, Cycle, Article, Reminder, UserSettings } from '../types';

const DB_NAME = 'cycletrack.db';

class DatabaseService {
  private db: SQLite.WebSQLDatabase | null = null;

  async init() {
    this.db = SQLite.openDatabase(DB_NAME);
    await this.createTables();
    await this.seedArticles();
  }

  private createTables(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      this.db.transaction(
        (tx) => {
          // DayLogs table
          tx.executeSql(`
            CREATE TABLE IF NOT EXISTS day_logs (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              date TEXT NOT NULL UNIQUE,
              period INTEGER NOT NULL DEFAULT 0,
              flow TEXT,
              symptoms TEXT NOT NULL DEFAULT '[]',
              mood TEXT,
              weight REAL,
              bbt REAL,
              notes TEXT,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
          `);

          // Cycles table
          tx.executeSql(`
            CREATE TABLE IF NOT EXISTS cycles (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              start_date TEXT NOT NULL,
              end_date TEXT,
              length INTEGER,
              predicted INTEGER NOT NULL DEFAULT 0,
              prediction TEXT,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
          `);

          // Articles table
          tx.executeSql(`
            CREATE TABLE IF NOT EXISTS articles (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              title TEXT NOT NULL,
              body TEXT NOT NULL,
              category TEXT NOT NULL,
              premium INTEGER NOT NULL DEFAULT 0,
              tags TEXT NOT NULL DEFAULT '[]',
              created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
          `);

          // Reminders table
          tx.executeSql(`
            CREATE TABLE IF NOT EXISTS reminders (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              type TEXT NOT NULL,
              title TEXT NOT NULL,
              body TEXT NOT NULL,
              schedule TEXT NOT NULL,
              enabled INTEGER NOT NULL DEFAULT 1,
              days_advance INTEGER,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
          `);

          // Settings table (single row)
          tx.executeSql(`
            CREATE TABLE IF NOT EXISTS settings (
              id INTEGER PRIMARY KEY CHECK (id = 1),
              average_cycle_length INTEGER NOT NULL DEFAULT 28,
              average_period_length INTEGER NOT NULL DEFAULT 5,
              luteal_phase_length INTEGER NOT NULL DEFAULT 14,
              last_period_start TEXT,
              theme TEXT NOT NULL DEFAULT 'auto',
              notifications_enabled INTEGER NOT NULL DEFAULT 1,
              is_premium INTEGER NOT NULL DEFAULT 0,
              onboarding_completed INTEGER NOT NULL DEFAULT 0
            );
          `);

          // Insert default settings
          tx.executeSql(`
            INSERT OR IGNORE INTO settings (id) VALUES (1);
          `);

          // Create indexes
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_day_logs_date ON day_logs(date);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_cycles_start_date ON cycles(start_date);');
          tx.executeSql('CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category);');

          // Create full-text search virtual table for articles and notes
          tx.executeSql(`
            CREATE VIRTUAL TABLE IF NOT EXISTS articles_fts USING fts4(
              content=articles,
              title,
              body,
              tags
            );
          `);
        },
        (error) => reject(error),
        () => resolve()
      );
    });
  }

  // DayLog operations
  async saveDayLog(log: DayLog): Promise<number> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const symptomsJson = JSON.stringify(log.symptoms);

      this.db.transaction((tx) => {
        tx.executeSql(
          `INSERT OR REPLACE INTO day_logs
           (date, period, flow, symptoms, mood, weight, bbt, notes, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
          [
            log.date,
            log.period ? 1 : 0,
            log.flow || null,
            symptomsJson,
            log.mood || null,
            log.weight || null,
            log.bbt || null,
            log.notes || null,
          ],
          (_, result) => resolve(result.insertId || 0),
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  async getDayLog(date: string): Promise<DayLog | null> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      this.db.transaction((tx) => {
        tx.executeSql(
          'SELECT * FROM day_logs WHERE date = ?',
          [date],
          (_, result) => {
            if (result.rows.length > 0) {
              const row = result.rows.item(0);
              resolve(this.parseDayLogRow(row));
            } else {
              resolve(null);
            }
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  async getDayLogsInRange(startDate: string, endDate: string): Promise<DayLog[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      this.db.transaction((tx) => {
        tx.executeSql(
          'SELECT * FROM day_logs WHERE date >= ? AND date <= ? ORDER BY date ASC',
          [startDate, endDate],
          (_, result) => {
            const logs: DayLog[] = [];
            for (let i = 0; i < result.rows.length; i++) {
              logs.push(this.parseDayLogRow(result.rows.item(i)));
            }
            resolve(logs);
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  async getAllDayLogs(): Promise<DayLog[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      this.db.transaction((tx) => {
        tx.executeSql(
          'SELECT * FROM day_logs ORDER BY date DESC',
          [],
          (_, result) => {
            const logs: DayLog[] = [];
            for (let i = 0; i < result.rows.length; i++) {
              logs.push(this.parseDayLogRow(result.rows.item(i)));
            }
            resolve(logs);
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // Cycle operations
  async saveCycle(cycle: Cycle): Promise<number> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const predictionJson = cycle.prediction ? JSON.stringify(cycle.prediction) : null;

      this.db.transaction((tx) => {
        tx.executeSql(
          `INSERT INTO cycles
           (start_date, end_date, length, predicted, prediction, updated_at)
           VALUES (?, ?, ?, ?, ?, datetime('now'))`,
          [
            cycle.startDate,
            cycle.endDate || null,
            cycle.length || null,
            cycle.predicted ? 1 : 0,
            predictionJson,
          ],
          (_, result) => resolve(result.insertId || 0),
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  async updateCycle(id: number, cycle: Partial<Cycle>): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const updates: string[] = [];
      const values: any[] = [];

      if (cycle.endDate !== undefined) {
        updates.push('end_date = ?');
        values.push(cycle.endDate);
      }
      if (cycle.length !== undefined) {
        updates.push('length = ?');
        values.push(cycle.length);
      }
      if (cycle.prediction !== undefined) {
        updates.push('prediction = ?');
        values.push(JSON.stringify(cycle.prediction));
      }

      updates.push("updated_at = datetime('now')");
      values.push(id);

      this.db.transaction((tx) => {
        tx.executeSql(
          `UPDATE cycles SET ${updates.join(', ')} WHERE id = ?`,
          values,
          () => resolve(),
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  async getAllCycles(): Promise<Cycle[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      this.db.transaction((tx) => {
        tx.executeSql(
          'SELECT * FROM cycles ORDER BY start_date DESC',
          [],
          (_, result) => {
            const cycles: Cycle[] = [];
            for (let i = 0; i < result.rows.length; i++) {
              cycles.push(this.parseCycleRow(result.rows.item(i)));
            }
            resolve(cycles);
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // Article operations
  async seedArticles(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      this.db.transaction((tx) => {
        // Check if articles already exist
        tx.executeSql(
          'SELECT COUNT(*) as count FROM articles',
          [],
          (_, result) => {
            if (result.rows.item(0).count === 0) {
              // Insert sample articles
              const articles = this.getSampleArticles();
              articles.forEach((article) => {
                tx.executeSql(
                  `INSERT INTO articles (title, body, category, premium, tags)
                   VALUES (?, ?, ?, ?, ?)`,
                  [
                    article.title,
                    article.body,
                    article.category,
                    article.premium ? 1 : 0,
                    JSON.stringify(article.tags),
                  ]
                );
              });
            }
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      }, (error) => reject(error), () => resolve());
    });
  }

  async searchArticles(query: string): Promise<Article[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      this.db.transaction((tx) => {
        tx.executeSql(
          `SELECT a.* FROM articles a
           LEFT JOIN articles_fts fts ON a.rowid = fts.rowid
           WHERE fts.articles_fts MATCH ? OR a.category LIKE ?
           ORDER BY a.created_at DESC`,
          [query, `%${query}%`],
          (_, result) => {
            const articles: Article[] = [];
            for (let i = 0; i < result.rows.length; i++) {
              articles.push(this.parseArticleRow(result.rows.item(i)));
            }
            resolve(articles);
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  async getArticlesByCategory(category: string): Promise<Article[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      this.db.transaction((tx) => {
        tx.executeSql(
          'SELECT * FROM articles WHERE category = ? ORDER BY created_at DESC',
          [category],
          (_, result) => {
            const articles: Article[] = [];
            for (let i = 0; i < result.rows.length; i++) {
              articles.push(this.parseArticleRow(result.rows.item(i)));
            }
            resolve(articles);
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // Settings operations
  async getSettings(): Promise<UserSettings> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      this.db.transaction((tx) => {
        tx.executeSql(
          'SELECT * FROM settings WHERE id = 1',
          [],
          (_, result) => {
            if (result.rows.length > 0) {
              const row = result.rows.item(0);
              resolve({
                averageCycleLength: row.average_cycle_length,
                averagePeriodLength: row.average_period_length,
                lutealPhaseLength: row.luteal_phase_length,
                lastPeriodStart: row.last_period_start,
                theme: row.theme,
                notificationsEnabled: row.notifications_enabled === 1,
                isPremium: row.is_premium === 1,
                onboardingCompleted: row.onboarding_completed === 1,
              });
            } else {
              reject(new Error('Settings not found'));
            }
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  async updateSettings(settings: Partial<UserSettings>): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not initialized'));
        return;
      }

      const updates: string[] = [];
      const values: any[] = [];

      if (settings.averageCycleLength !== undefined) {
        updates.push('average_cycle_length = ?');
        values.push(settings.averageCycleLength);
      }
      if (settings.averagePeriodLength !== undefined) {
        updates.push('average_period_length = ?');
        values.push(settings.averagePeriodLength);
      }
      if (settings.lutealPhaseLength !== undefined) {
        updates.push('luteal_phase_length = ?');
        values.push(settings.lutealPhaseLength);
      }
      if (settings.lastPeriodStart !== undefined) {
        updates.push('last_period_start = ?');
        values.push(settings.lastPeriodStart);
      }
      if (settings.theme !== undefined) {
        updates.push('theme = ?');
        values.push(settings.theme);
      }
      if (settings.notificationsEnabled !== undefined) {
        updates.push('notifications_enabled = ?');
        values.push(settings.notificationsEnabled ? 1 : 0);
      }
      if (settings.isPremium !== undefined) {
        updates.push('is_premium = ?');
        values.push(settings.isPremium ? 1 : 0);
      }
      if (settings.onboardingCompleted !== undefined) {
        updates.push('onboarding_completed = ?');
        values.push(settings.onboardingCompleted ? 1 : 0);
      }

      this.db.transaction((tx) => {
        tx.executeSql(
          `UPDATE settings SET ${updates.join(', ')} WHERE id = 1`,
          values,
          () => resolve(),
          (_, error) => {
            reject(error);
            return false;
          }
        );
      });
    });
  }

  // Helper methods
  private parseDayLogRow(row: any): DayLog {
    return {
      id: row.id,
      date: row.date,
      period: row.period === 1,
      flow: row.flow,
      symptoms: JSON.parse(row.symptoms),
      mood: row.mood,
      weight: row.weight,
      bbt: row.bbt,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private parseCycleRow(row: any): Cycle {
    return {
      id: row.id,
      startDate: row.start_date,
      endDate: row.end_date,
      length: row.length,
      predicted: row.predicted === 1,
      prediction: row.prediction ? JSON.parse(row.prediction) : undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private parseArticleRow(row: any): Article {
    return {
      id: row.id,
      title: row.title,
      body: row.body,
      category: row.category,
      premium: row.premium === 1,
      tags: JSON.parse(row.tags),
      createdAt: row.created_at,
    };
  }

  private getSampleArticles() {
    return [
      {
        title: 'Understanding Your Menstrual Cycle',
        body: 'Your menstrual cycle is controlled by hormones. Each month, your body prepares for pregnancy...',
        category: 'Education',
        premium: false,
        tags: ['basics', 'cycle', 'hormones'],
      },
      {
        title: 'Tracking Your Fertile Window',
        body: 'The fertile window is the 5-6 days when pregnancy is possible. It includes the day of ovulation...',
        category: 'Fertility',
        premium: false,
        tags: ['fertility', 'ovulation', 'conception'],
      },
      {
        title: 'Advanced Analytics: Understanding Patterns',
        body: 'By analyzing your cycle data over time, you can identify patterns and predict future cycles...',
        category: 'Analytics',
        premium: true,
        tags: ['analytics', 'patterns', 'prediction'],
      },
      {
        title: 'Managing PMS Symptoms',
        body: 'PMS affects many women. Common symptoms include mood changes, bloating, and cramps...',
        category: 'Health',
        premium: false,
        tags: ['pms', 'symptoms', 'wellness'],
      },
      {
        title: 'Nutrition for Better Cycles',
        body: 'What you eat can impact your menstrual health. Key nutrients include iron, magnesium...',
        category: 'Wellness',
        premium: true,
        tags: ['nutrition', 'diet', 'health'],
      },
    ];
  }
}

export default new DatabaseService();
