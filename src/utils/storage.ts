import { DailyTrackerState, TimerSettings } from '../types';

const SETTINGS_KEY = 'horizon20_settings_v1';
const TRACKER_KEY = 'horizon20_tracker_v1';

export const DEFAULT_SETTINGS: TimerSettings = {
  workMinutes: 20,
  breakSeconds: 20,
  theme: 'light',
  soundEnabled: true,
  notificationsEnabled: false,
  autoStartNext: true,
  dailyGoal: 12,
};

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayDateString(date: Date = new Date()): string {
  const yesterday = new Date(date);
  yesterday.setDate(yesterday.getDate() - 1);
  return getLocalDateString(yesterday);
}

export function loadSettings(): TimerSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      return {
        ...DEFAULT_SETTINGS,
        theme: prefersDark ? 'dark' : 'light',
      };
    }
    const parsed = JSON.parse(raw) as Partial<TimerSettings>;
    return {
      workMinutes: clampNumber(parsed.workMinutes, 1, 90, DEFAULT_SETTINGS.workMinutes),
      breakSeconds: clampNumber(parsed.breakSeconds, 5, 180, DEFAULT_SETTINGS.breakSeconds),
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      notificationsEnabled:
        typeof parsed.notificationsEnabled === 'boolean' ? parsed.notificationsEnabled : false,
      autoStartNext: typeof parsed.autoStartNext === 'boolean' ? parsed.autoStartNext : true,
      dailyGoal: clampNumber(parsed.dailyGoal, 1, 40, DEFAULT_SETTINGS.dailyGoal),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: TimerSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadTrackerState(): DailyTrackerState {
  const today = getLocalDateString();
  const yesterday = getYesterdayDateString();

  const emptyState: DailyTrackerState = {
    todayDate: today,
    breaksToday: 0,
    focusSecondsToday: 0,
    currentStreak: 0,
    lastActiveDate: null,
    history: {},
  };

  try {
    const raw = localStorage.getItem(TRACKER_KEY);
    if (!raw) return emptyState;

    const parsed = JSON.parse(raw) as Partial<DailyTrackerState>;
    const history: Record<string, number> =
      parsed.history && typeof parsed.history === 'object' ? { ...parsed.history } : {};

    const lastActiveDate = typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null;
    const storedStreak = typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0;

    // Preserve streak if last active was today or yesterday; otherwise reset to 0
    const streakIsAlive = lastActiveDate === today || lastActiveDate === yesterday;
    const effectiveStreak = streakIsAlive ? storedStreak : 0;

    if (parsed.todayDate === today) {
      return {
        todayDate: today,
        breaksToday: typeof parsed.breaksToday === 'number' ? parsed.breaksToday : 0,
        focusSecondsToday:
          typeof parsed.focusSecondsToday === 'number' ? parsed.focusSecondsToday : 0,
        currentStreak: effectiveStreak,
        lastActiveDate,
        history,
      };
    }

    // Rolled over to a new day
    return {
      todayDate: today,
      breaksToday: 0,
      focusSecondsToday: 0,
      currentStreak: effectiveStreak,
      lastActiveDate,
      history,
    };
  } catch {
    return emptyState;
  }
}

export function saveTrackerState(state: DailyTrackerState): void {
  try {
    localStorage.setItem(TRACKER_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordCompletedBreak(prev: DailyTrackerState): DailyTrackerState {
  const today = getLocalDateString();
  const yesterday = getYesterdayDateString();

  const isSameDay = prev.todayDate === today;
  const breaksToday = (isSameDay ? prev.breaksToday : 0) + 1;
  const focusSecondsToday = isSameDay ? prev.focusSecondsToday : 0;

  let nextStreak = prev.currentStreak;
  if (prev.lastActiveDate === today) {
    nextStreak = Math.max(1, prev.currentStreak);
  } else if (prev.lastActiveDate === yesterday) {
    nextStreak = prev.currentStreak + 1;
  } else {
    nextStreak = 1;
  }

  const nextHistory = { ...prev.history, [today]: breaksToday };
  // Keep last 30 days to avoid unbounded growth
  const sortedKeys = Object.keys(nextHistory).sort();
  if (sortedKeys.length > 30) {
    for (const key of sortedKeys.slice(0, sortedKeys.length - 30)) {
      delete nextHistory[key];
    }
  }

  return {
    todayDate: today,
    breaksToday,
    focusSecondsToday,
    currentStreak: nextStreak,
    lastActiveDate: today,
    history: nextHistory,
  };
}

export function addFocusSeconds(prev: DailyTrackerState, seconds: number): DailyTrackerState {
  const today = getLocalDateString();
  if (prev.todayDate !== today) {
    return {
      ...loadTrackerState(),
      focusSecondsToday: seconds,
    };
  }
  return {
    ...prev,
    focusSecondsToday: prev.focusSecondsToday + seconds,
  };
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}
