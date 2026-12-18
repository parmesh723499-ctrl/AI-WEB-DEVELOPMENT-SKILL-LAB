import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  Eye,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Settings,
  SkipForward,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BreakOverlay } from './components/BreakOverlay';
import { CircularTimerRing } from './components/CircularTimerRing';
import { DailyTrackerPanel } from './components/DailyTrackerPanel';
import { SettingsModal } from './components/SettingsModal';
import { EYE_CARE_TIPS } from './data/tips';
import { DailyTrackerState, TimerMode, TimerSettings } from './types';
import {
  getNotificationPermission,
  NotificationPermissionState,
  requestNotificationPermission,
  sendDesktopNotification,
} from './utils/notifications';
import { playBreakEndChime, playBreakStartChime, unlockAudio } from './utils/sound';
import {
  addFocusSeconds,
  DEFAULT_SETTINGS,
  loadSettings,
  loadTrackerState,
  recordCompletedBreak,
  saveSettings,
  saveTrackerState,
} from './utils/storage';

function formatMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const [settings, setSettings] = useState<TimerSettings>(() => loadSettings());
  const [tracker, setTracker] = useState<DailyTrackerState>(() => loadTrackerState());

  const [mode, setMode] = useState<TimerMode>('work');
  const [secondsLeft, setSecondsLeft] = useState<number>(() => loadSettings().workMinutes * 60);
  const [totalSessionSeconds, setTotalSessionSeconds] = useState<number>(
    () => loadSettings().workMinutes * 60
  );
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const [tipIndex, setTipIndex] = useState<number>(0);
  const [overlayMinimized, setOverlayMinimized] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>(() => getNotificationPermission());

  // Timestamp refs for drift-free countdown even when tab is backgrounded
  const endTimeRef = useRef<number | null>(null);
  const lastFocusTickRef = useRef<number | null>(null);
  const unloggedFocusSecondsRef = useRef<number>(0);
  const secondsLeftRef = useRef<number>(secondsLeft);
  secondsLeftRef.current = secondsLeft;

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Persist settings
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Persist tracker
  useEffect(() => {
    saveTrackerState(tracker);
  }, [tracker]);

  // Update browser tab title dynamically
  useEffect(() => {
    const formatted = formatMMSS(secondsLeft);
    const label = mode === 'work' ? 'Focus' : 'Break';
    document.title = isRunning ? `${formatted} - ${label}` : `${formatted} - ${label} · Horizon 20`;
  }, [secondsLeft, mode, isRunning]);

  const flushFocusSeconds = useCallback(() => {
    const buffered = Math.floor(unloggedFocusSecondsRef.current);
    if (buffered > 0) {
      unloggedFocusSecondsRef.current -= buffered;
      setTracker((prev) => addFocusSeconds(prev, buffered));
    }
  }, []);

  const enterMode = useCallback(
    (nextMode: TimerMode, shouldRun: boolean, countCompletedBreak: boolean) => {
      flushFocusSeconds();

      if (countCompletedBreak) {
        setTracker((prev) => recordCompletedBreak(prev));
      }

      const nextDuration =
        nextMode === 'work' ? settings.workMinutes * 60 : settings.breakSeconds;

      setMode(nextMode);
      setTotalSessionSeconds(nextDuration);
      setSecondsLeft(nextDuration);
      secondsLeftRef.current = nextDuration;
      setIsRunning(shouldRun);

      if (shouldRun) {
        endTimeRef.current = Date.now() + nextDuration * 1000;
        lastFocusTickRef.current = nextMode === 'work' ? Date.now() : null;
      } else {
        endTimeRef.current = null;
        lastFocusTickRef.current = null;
      }

      if (nextMode === 'break') {
        setOverlayMinimized(false);
        setTipIndex((prev) => (prev + 1) % EYE_CARE_TIPS.length);
      }
    },
    [flushFocusSeconds, settings.breakSeconds, settings.workMinutes]
  );

  // Handle natural completion of a session
  const handleSessionComplete = useCallback(() => {
    if (mode === 'work') {
      if (settings.soundEnabled) {
        playBreakStartChime();
      }
      if (settings.notificationsEnabled) {
        sendDesktopNotification(
          'Time for a 20-second eye break',
          'Look at something at least 20 feet away and blink slowly.'
        );
      }
      enterMode('break', settings.autoStartNext, false);
    } else {
      if (settings.soundEnabled) {
        playBreakEndChime();
      }
      if (settings.notificationsEnabled) {
        sendDesktopNotification(
          'Eye break complete',
          'Your eyes are rested. Ready for your next focus session.'
        );
      }
      enterMode('work', settings.autoStartNext, true);
    }
  }, [
    enterMode,
    mode,
    settings.autoStartNext,
    settings.notificationsEnabled,
    settings.soundEnabled,
  ]);

  // Accurate interval loop
  useEffect(() => {
    if (!isRunning) {
      endTimeRef.current = null;
      lastFocusTickRef.current = null;
      flushFocusSeconds();
      return;
    }

    if (endTimeRef.current === null) {
      endTimeRef.current = Date.now() + secondsLeftRef.current * 1000;
    }
    if (mode === 'work' && lastFocusTickRef.current === null) {
      lastFocusTickRef.current = Date.now();
    }

    const intervalId = window.setInterval(() => {
      const now = Date.now();

      if (mode === 'work' && lastFocusTickRef.current !== null) {
        const deltaSec = (now - lastFocusTickRef.current) / 1000;
        lastFocusTickRef.current = now;
        unloggedFocusSecondsRef.current += deltaSec;
        if (unloggedFocusSecondsRef.current >= 10) {
          flushFocusSeconds();
        }
      }

      if (endTimeRef.current !== null) {
        const remaining = Math.max(0, Math.ceil((endTimeRef.current - now) / 1000));
        setSecondsLeft((prev) => (prev === remaining ? prev : remaining));
        if (remaining <= 0) {
          endTimeRef.current = null;
          handleSessionComplete();
        }
      }
    }, 250);

    return () => window.clearInterval(intervalId);
  }, [flushFocusSeconds, handleSessionComplete, isRunning, mode]);

  // Controls
  const handleToggleRun = useCallback(() => {
    unlockAudio();
    setIsRunning((prev) => {
      const next = !prev;
      if (next) {
        endTimeRef.current = Date.now() + secondsLeft * 1000;
        lastFocusTickRef.current = mode === 'work' ? Date.now() : null;
      } else {
        endTimeRef.current = null;
        lastFocusTickRef.current = null;
      }
      return next;
    });
  }, [mode, secondsLeft]);

  const handleReset = useCallback(() => {
    unlockAudio();
    flushFocusSeconds();
    const duration = mode === 'work' ? settings.workMinutes * 60 : settings.breakSeconds;
    setIsRunning(false);
    setTotalSessionSeconds(duration);
    setSecondsLeft(duration);
    endTimeRef.current = null;
    lastFocusTickRef.current = null;
  }, [flushFocusSeconds, mode, settings.breakSeconds, settings.workMinutes]);

  const handleSkip = useCallback(() => {
    unlockAudio();
    if (mode === 'work') {
      if (settings.soundEnabled) playBreakStartChime();
      enterMode('break', true, false);
    } else {
      // If user already rested for most of the break or skips break early, return cleanly to work
      const restedEnough = totalSessionSeconds - secondsLeft >= Math.min(10, totalSessionSeconds);
      enterMode('work', settings.autoStartNext, restedEnough);
    }
  }, [
    enterMode,
    mode,
    secondsLeft,
    settings.autoStartNext,
    settings.soundEnabled,
    totalSessionSeconds,
  ]);

  const handleExtendBreak = useCallback((extraSeconds: number) => {
    setSecondsLeft((prev) => prev + extraSeconds);
    setTotalSessionSeconds((prev) => prev + extraSeconds);
    if (endTimeRef.current !== null) {
      endTimeRef.current += extraSeconds * 1000;
    }
  }, []);

  const handleUpdateSettings = useCallback(
    (partial: Partial<TimerSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...partial };
        // If user adjusts duration while timer is paused, immediately reflect it on the ring
        if (!isRunning) {
          if (partial.workMinutes !== undefined && mode === 'work') {
            const nextSec = next.workMinutes * 60;
            setSecondsLeft(nextSec);
            setTotalSessionSeconds(nextSec);
          }
          if (partial.breakSeconds !== undefined && mode === 'break') {
            const nextSec = next.breakSeconds;
            setSecondsLeft(nextSec);
            setTotalSessionSeconds(nextSec);
          }
        }
        return next;
      });
    },
    [isRunning, mode]
  );

  const handleRequestNotifications = useCallback(async () => {
    const result = await requestNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      handleUpdateSettings({ notificationsEnabled: true });
      sendDesktopNotification(
        'Notifications enabled',
        'Horizon 20 will gently remind you when it is time to rest your eyes.'
      );
    }
  }, [handleUpdateSettings]);

  const handleResetDefaults = useCallback(() => {
    const currentTheme = settings.theme;
    const next = { ...DEFAULT_SETTINGS, theme: currentTheme };
    setSettings(next);
    if (!isRunning) {
      const duration = mode === 'work' ? next.workMinutes * 60 : next.breakSeconds;
      setSecondsLeft(duration);
      setTotalSessionSeconds(duration);
    }
  }, [isRunning, mode, settings.theme]);

  const handleResetTodayStats = useCallback(() => {
    setTracker((prev) => {
      const nextHistory = { ...prev.history };
      delete nextHistory[prev.todayDate];
      return {
        ...prev,
        breaksToday: 0,
        focusSecondsToday: 0,
        history: nextHistory,
      };
    });
  }, []);

  // Global keyboard shortcuts (Space: start/pause, R: reset, S: skip)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isSettingsOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleRun();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReset();
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        handleSkip();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReset, handleSkip, handleToggleRun, isSettingsOpen]);

  const currentTip = useMemo(() => EYE_CARE_TIPS[tipIndex], [tipIndex]);
  const formattedTime = useMemo(() => formatMMSS(secondsLeft), [secondsLeft]);

  const nextLabel =
    mode === 'work'
      ? `Next · ${settings.breakSeconds}s eye break`
      : `Next · ${settings.workMinutes}m focus`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f3] dark:bg-[#131715] text-[#18221e] dark:text-[#edf2ee] transition-colors duration-200">
      {/* Three-Zone Top Bar */}
      <header className="w-full border-b border-[#e2e7e2] dark:border-[#232b27] bg-[#f4f6f3]/90 dark:bg-[#131715]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#timer"
            className="text-lg font-bold tracking-tight text-[#18221e] dark:text-[#edf2ee] whitespace-nowrap shrink-0"
          >
            Horizon 20
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#53645d] dark:text-[#98a6a0]"
          >
            <a
              href="#timer"
              className="hover:text-[#18221e] dark:hover:text-[#edf2ee] transition-colors whitespace-nowrap shrink-0"
            >
              Timer
            </a>
            <a
              href="#rule"
              className="hover:text-[#18221e] dark:hover:text-[#edf2ee] transition-colors whitespace-nowrap shrink-0"
            >
              20-20-20 Rule
            </a>
            <a
              href="#tips"
              className="hover:text-[#18221e] dark:hover:text-[#edf2ee] transition-colors whitespace-nowrap shrink-0"
            >
              Eye Exercises
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="min-h-[44px] px-4 py-2 inline-flex items-center gap-2 rounded-xl text-sm font-medium bg-white dark:bg-[#1c231f] border border-[#d9e0da] dark:border-[#2c3631] text-[#18221e] dark:text-[#edf2ee] hover:bg-[#eef2ee] dark:hover:bg-[#242c28] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b7a67]"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        <section
          id="timer"
          aria-label="Eye strain break timer"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* Left 7 Cols: Dominant Timer Focal Anchor */}
          <div className="lg:col-span-7 bg-white dark:bg-[#1a201d] border border-[#dfe5e0] dark:border-[#2a332e] rounded-2xl p-6 sm:p-10 flex flex-col items-center">
            {/* Mode Segmented Control & Quick Toolbar */}
            <div className="w-full flex flex-wrap items-center justify-between gap-3">
              <div
                className="inline-flex items-center p-1 rounded-xl bg-[#eff3ef] dark:bg-[#232b27]"
                role="tablist"
                aria-label="Session mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'work'}
                  onClick={() => {
                    if (mode !== 'work') enterMode('work', false, false);
                  }}
                  className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'work'
                      ? 'bg-white dark:bg-[#141816] text-[#18221e] dark:text-[#edf2ee] shadow-xs'
                      : 'text-[#556660] dark:text-[#98a6a0] hover:text-[#18221e] dark:hover:text-[#edf2ee]'
                  }`}
                >
                  Work ({settings.workMinutes}m)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'break'}
                  onClick={() => {
                    if (mode !== 'break') enterMode('break', false, false);
                  }}
                  className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'break'
                      ? 'bg-white dark:bg-[#141816] text-[#18221e] dark:text-[#edf2ee] shadow-xs'
                      : 'text-[#556660] dark:text-[#98a6a0] hover:text-[#18221e] dark:hover:text-[#edf2ee]'
                  }`}
                >
                  Break ({settings.breakSeconds}s)
                </button>
              </div>

              {/* Quick sensory & theme toggles */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    handleUpdateSettings({ soundEnabled: !settings.soundEnabled });
                  }}
                  aria-label={settings.soundEnabled ? 'Mute sound chimes' : 'Enable sound chimes'}
                  title={settings.soundEnabled ? 'Sound on' : 'Sound muted'}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#556660] dark:text-[#98a6a0] hover:bg-[#eff3ef] dark:hover:bg-[#232b27] hover:text-[#18221e] dark:hover:text-[#edf2ee] transition-colors"
                >
                  {settings.soundEnabled ? (
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (notificationPermission === 'default') {
                      handleRequestNotifications();
                    } else {
                      handleUpdateSettings({
                        notificationsEnabled: !settings.notificationsEnabled,
                      });
                    }
                  }}
                  aria-label={
                    settings.notificationsEnabled && notificationPermission === 'granted'
                      ? 'Disable desktop notifications'
                      : 'Enable desktop notifications'
                  }
                  title={
                    settings.notificationsEnabled && notificationPermission === 'granted'
                      ? 'Notifications on'
                      : 'Notifications off'
                  }
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#556660] dark:text-[#98a6a0] hover:bg-[#eff3ef] dark:hover:bg-[#232b27] hover:text-[#18221e] dark:hover:text-[#edf2ee] transition-colors"
                >
                  {settings.notificationsEnabled && notificationPermission === 'granted' ? (
                    <Bell className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <BellOff className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleUpdateSettings({
                      theme: settings.theme === 'light' ? 'dark' : 'light',
                    })
                  }
                  aria-label={
                    settings.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
                  }
                  title={settings.theme === 'light' ? 'Dark mode' : 'Light mode'}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#556660] dark:text-[#98a6a0] hover:bg-[#eff3ef] dark:hover:bg-[#232b27] hover:text-[#18221e] dark:hover:text-[#edf2ee] transition-colors"
                >
                  {settings.theme === 'light' ? (
                    <Moon className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Sun className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Circular Progress Ring */}
            <div className="my-8 w-full">
              <CircularTimerRing
                mode={mode}
                secondsLeft={secondsLeft}
                totalSeconds={totalSessionSeconds}
                isRunning={isRunning}
                formattedTime={formattedTime}
                nextLabel={nextLabel}
              />
            </div>

            {/* Primary Timer Controls */}
            <div className="w-full flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleToggleRun}
                className={`min-h-[48px] px-7 py-3 inline-flex items-center justify-center gap-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  mode === 'work'
                    ? 'bg-[#2b7a67] dark:bg-[#57b89f] text-white dark:text-[#0f1714] hover:bg-[#236656] dark:hover:bg-[#69c6ae] focus-visible:outline-[#2b7a67]'
                    : 'bg-[#397396] dark:bg-[#6aa8cc] text-white dark:text-[#0e161b] hover:bg-[#2f607e] dark:hover:bg-[#7bb6d8] focus-visible:outline-[#397396]'
                }`}
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Start</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="min-h-[48px] px-5 py-3 inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium bg-[#eff3ef] dark:bg-[#232b27] text-[#283530] dark:text-[#dce4df] hover:bg-[#e3eae4] dark:hover:bg-[#2b3530] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b7a67]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={handleSkip}
                className="min-h-[48px] px-5 py-3 inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium bg-[#eff3ef] dark:bg-[#232b27] text-[#283530] dark:text-[#dce4df] hover:bg-[#e3eae4] dark:hover:bg-[#2b3530] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b7a67]"
              >
                <SkipForward className="w-4 h-4" aria-hidden="true" />
                <span>{mode === 'work' ? 'Skip to Break' : 'Skip to Work'}</span>
              </button>
            </div>

            {mode === 'break' && overlayMinimized && (
              <button
                type="button"
                onClick={() => setOverlayMinimized(false)}
                className="mt-4 min-h-[44px] px-4 py-2 inline-flex items-center gap-2 rounded-xl text-xs font-medium text-[#397396] dark:text-[#7db6d6] hover:bg-[#edf3f7] dark:hover:bg-[#1b272e] transition-colors whitespace-nowrap"
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                <span>Open Guided Break View</span>
              </button>
            )}

            <p className="mt-6 text-xs text-[#697a73] dark:text-[#84938d] text-center">
              Space to start or pause · R to reset · S to skip
            </p>
          </div>

          {/* Right 5 Cols: Daily Tracker + Upcoming Eye Cue */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <DailyTrackerPanel
              tracker={tracker}
              dailyGoal={settings.dailyGoal}
              workMinutes={settings.workMinutes}
              breakSeconds={settings.breakSeconds}
            />

            <section
              aria-labelledby="next-cue-heading"
              className="bg-white dark:bg-[#1a201d] border border-[#dfe5e0] dark:border-[#2a332e] rounded-2xl p-6 sm:p-7"
            >
              <div className="flex items-center justify-between gap-4">
                <h2
                  id="next-cue-heading"
                  className="text-base font-semibold text-[#18221e] dark:text-[#edf2ee]"
                >
                  Next Break Cue
                </h2>
                <button
                  type="button"
                  onClick={() => setTipIndex((prev) => (prev + 1) % EYE_CARE_TIPS.length)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#2b7a67] dark:text-[#57b89f] hover:bg-[#eff4f1] dark:hover:bg-[#232b27] transition-colors whitespace-nowrap shrink-0"
                >
                  Cycle Tip
                </button>
              </div>

              <h3 className="mt-3 text-lg font-semibold text-[#18221e] dark:text-[#edf2ee]">
                {currentTip.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#52635c] dark:text-[#9ea9a4]">
                {currentTip.instruction}
              </p>
            </section>
          </div>
        </section>

        {/* Quiet Educational 20-20-20 Reference Section */}
        <section
          id="rule"
          aria-labelledby="rule-heading"
          className="mt-12 pt-10 border-t border-[#dfe5e0] dark:border-[#252e29]"
        >
          <div className="max-w-2xl">
            <h2
              id="rule-heading"
              className="text-xl sm:text-2xl font-semibold tracking-tight text-[#18221e] dark:text-[#edf2ee] [text-wrap:balance]"
            >
              Why the 20-20-20 Rule Works
            </h2>
            <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#52635c] dark:text-[#9ea9a4]">
              Focusing on a nearby screen keeps your eye’s ciliary muscles contracted and reduces
              your natural blink rate. Short, regular distance breaks let those muscles relax
              before fatigue sets in.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-[#1a201d] border border-[#dfe5e0] dark:border-[#2a332e] rounded-2xl p-6">
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#2b7a67] dark:text-[#57b89f]">
                20 minutes
              </div>
              <h3 className="mt-2 text-base font-semibold text-[#18221e] dark:text-[#edf2ee]">
                Steady Focus Intervals
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#556660] dark:text-[#98a6a0]">
                Work comfortably without losing flow, knowing a gentle chime will remind you before
                digital eye strain builds up.
              </p>
            </div>

            <div className="bg-white dark:bg-[#1a201d] border border-[#dfe5e0] dark:border-[#2a332e] rounded-2xl p-6">
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#397396] dark:text-[#6aa8cc]">
                20 feet
              </div>
              <h3 className="mt-2 text-base font-semibold text-[#18221e] dark:text-[#edf2ee]">
                Distant Visual Anchor
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#556660] dark:text-[#98a6a0]">
                Looking at least 20 feet (6 meters) away shifts your eyes to optical infinity,
                releasing near-focus muscle tension.
              </p>
            </div>

            <div className="bg-white dark:bg-[#1a201d] border border-[#dfe5e0] dark:border-[#2a332e] rounded-2xl p-6">
              <div className="font-mono text-2xl font-semibold tabular-nums text-[#2b7a67] dark:text-[#57b89f]">
                20 seconds
              </div>
              <h3 className="mt-2 text-base font-semibold text-[#18221e] dark:text-[#edf2ee]">
                Full Tear-Film Reset
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#556660] dark:text-[#98a6a0]">
                Twenty unhurried seconds give your focusing muscles time to unwind and let a few
                slow blinks rehydrate dry eyes.
              </p>
            </div>
          </div>
        </section>

        {/* Eye Exercises Reference */}
        <section
          id="tips"
          aria-labelledby="tips-heading"
          className="mt-12 pt-10 border-t border-[#dfe5e0] dark:border-[#252e29]"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2
              id="tips-heading"
              className="text-xl sm:text-2xl font-semibold tracking-tight text-[#18221e] dark:text-[#edf2ee]"
            >
              Guided Break Prompts
            </h2>
            <span className="text-xs text-[#5d6e67] dark:text-[#91a09a]">
              Rotated automatically on each break
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {EYE_CARE_TIPS.map((tip, idx) => (
              <article
                key={tip.id}
                className="bg-white dark:bg-[#1a201d] border border-[#dfe5e0] dark:border-[#2a332e] rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-xs tabular-nums text-[#677872] dark:text-[#8c9b95]">
                    0{idx + 1}
                  </span>
                  <h3 className="mt-1.5 text-base font-semibold text-[#18221e] dark:text-[#edf2ee]">
                    {tip.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#556660] dark:text-[#98a6a0]">
                    {tip.instruction}
                  </p>
                </div>
                <p className="mt-4 pt-3 border-t border-[#edf1ed] dark:border-[#252e29] text-xs font-medium text-[#2b7a67] dark:text-[#57b89f]">
                  {tip.focusCue}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="w-full border-t border-[#e2e7e2] dark:border-[#232b27] mt-12">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#61726c] dark:text-[#899791]">
          <span>Horizon 20 · 20-20-20 Eye Strain Break Timer</span>
          <span>Progress and preferences saved locally in your browser</span>
        </div>
      </footer>

      {/* Guided Break Full-Screen Overlay */}
      <BreakOverlay
        isOpen={mode === 'break' && !overlayMinimized}
        secondsLeft={secondsLeft}
        totalSeconds={totalSessionSeconds}
        isRunning={isRunning}
        tip={currentTip}
        onToggleRun={handleToggleRun}
        onSkipToWork={handleSkip}
        onExtendBreak={handleExtendBreak}
        onNextTip={() => setTipIndex((prev) => (prev + 1) % EYE_CARE_TIPS.length)}
        onMinimize={() => setOverlayMinimized(true)}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        notificationPermission={notificationPermission}
        onClose={() => setIsSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onTestSound={() => {
          unlockAudio();
          playBreakStartChime();
        }}
        onRequestNotifications={handleRequestNotifications}
        onResetDefaults={handleResetDefaults}
        onResetTodayStats={handleResetTodayStats}
      />
    </div>
  );
}
