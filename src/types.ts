export type TimerMode = 'work' | 'break';

export type ThemeMode = 'light' | 'dark';

export interface TimerSettings {
  workMinutes: number;
  breakSeconds: number;
  theme: ThemeMode;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  autoStartNext: boolean;
  dailyGoal: number;
}

export interface DailyTrackerState {
  todayDate: string; // YYYY-MM-DD (local)
  breaksToday: number;
  focusSecondsToday: number;
  currentStreak: number;
  lastActiveDate: string | null;
  history: Record<string, number>; // YYYY-MM-DD -> breaks completed
}

export interface EyeCareTip {
  id: string;
  title: string;
  instruction: string;
  focusCue: string;
}
