import React, { useEffect } from 'react';
import { Bell, Moon, Sun, Volume2, VolumeX, X } from 'lucide-react';
import { TimerSettings } from '../types';
import { NotificationPermissionState } from '../utils/notifications';

interface SettingsModalProps {
  isOpen: boolean;
  settings: TimerSettings;
  notificationPermission: NotificationPermissionState;
  onClose: () => void;
  onUpdateSettings: (partial: Partial<TimerSettings>) => void;
  onTestSound: () => void;
  onRequestNotifications: () => void;
  onResetDefaults: () => void;
  onResetTodayStats: () => void;
}

const WORK_PRESETS = [15, 20, 25, 45];
const BREAK_PRESETS = [20, 30, 45, 60];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  notificationPermission,
  onClose,
  onUpdateSettings,
  onTestSound,
  onRequestNotifications,
  onResetDefaults,
  onResetTodayStats,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#1a201d] border border-[#dce3dd] dark:border-[#2c3631] text-[#18221e] dark:text-[#edf2ee] shadow-xl p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#eaeeea] dark:border-[#27302b]">
          <h2 id="settings-modal-title" className="text-lg font-semibold">
            Timer Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#556660] dark:text-[#98a6a0] hover:bg-[#eff3ef] dark:hover:bg-[#242c28] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b7a67]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="divide-y divide-[#eaeeea] dark:divide-[#27302b]">
          {/* Work Duration */}
          <div className="py-5">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="work-duration-range" className="text-sm font-medium">
                Work Session Duration
              </label>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#2b7a67] dark:text-[#57b89f]">
                {settings.workMinutes} min
              </span>
            </div>

            <input
              id="work-duration-range"
              type="range"
              min={1}
              max={90}
              step={1}
              value={settings.workMinutes}
              onChange={(e) => onUpdateSettings({ workMinutes: Number(e.target.value) })}
              className="mt-3 w-full accent-[#2b7a67] dark:accent-[#57b89f] cursor-pointer"
            />

            <div className="mt-3 flex flex-wrap gap-2">
              {WORK_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onUpdateSettings({ workMinutes: mins })}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                    settings.workMinutes === mins
                      ? 'bg-[#2b7a67] dark:bg-[#57b89f] text-white dark:text-[#0f1714]'
                      : 'bg-[#f1f4f0] dark:bg-[#232b27] text-[#3a4a44] dark:text-[#c2cdc8] hover:bg-[#e5ebe6] dark:hover:bg-[#2b3530]'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>

          {/* Break Duration */}
          <div className="py-5">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="break-duration-range" className="text-sm font-medium">
                Break Session Duration
              </label>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#397396] dark:text-[#6aa8cc]">
                {settings.breakSeconds} sec
              </span>
            </div>

            <input
              id="break-duration-range"
              type="range"
              min={5}
              max={180}
              step={5}
              value={settings.breakSeconds}
              onChange={(e) => onUpdateSettings({ breakSeconds: Number(e.target.value) })}
              className="mt-3 w-full accent-[#397396] dark:accent-[#6aa8cc] cursor-pointer"
            />

            <div className="mt-3 flex flex-wrap gap-2">
              {BREAK_PRESETS.map((secs) => (
                <button
                  key={secs}
                  type="button"
                  onClick={() => onUpdateSettings({ breakSeconds: secs })}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                    settings.breakSeconds === secs
                      ? 'bg-[#397396] dark:bg-[#6aa8cc] text-white dark:text-[#0e161b]'
                      : 'bg-[#f1f4f0] dark:bg-[#232b27] text-[#3a4a44] dark:text-[#c2cdc8] hover:bg-[#e5ebe6] dark:hover:bg-[#2b3530]'
                  }`}
                >
                  {secs} sec
                </button>
              ))}
            </div>
          </div>

          {/* Daily Goal */}
          <div className="py-5 flex items-center justify-between gap-4">
            <div>
              <label htmlFor="daily-goal-input" className="text-sm font-medium block">
                Daily Break Goal
              </label>
              <span className="text-xs text-[#5d6e67] dark:text-[#91a09a]">
                Target breaks per workday
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease daily goal"
                onClick={() =>
                  onUpdateSettings({ dailyGoal: Math.max(1, settings.dailyGoal - 1) })
                }
                className="min-h-[44px] min-w-[44px] rounded-lg bg-[#f1f4f0] dark:bg-[#232b27] hover:bg-[#e5ebe6] dark:hover:bg-[#2c3631] font-mono text-base font-medium transition-colors"
              >
                -
              </button>
              <span
                id="daily-goal-input"
                className="w-10 text-center font-mono text-sm font-semibold tabular-nums"
              >
                {settings.dailyGoal}
              </span>
              <button
                type="button"
                aria-label="Increase daily goal"
                onClick={() =>
                  onUpdateSettings({ dailyGoal: Math.min(40, settings.dailyGoal + 1) })
                }
                className="min-h-[44px] min-w-[44px] rounded-lg bg-[#f1f4f0] dark:bg-[#232b27] hover:bg-[#e5ebe6] dark:hover:bg-[#2c3631] font-mono text-base font-medium transition-colors"
              >
                +
              </button>
            </div>
          </div>

          {/* Appearance */}
          <div className="py-5 flex items-center justify-between gap-4">
            <div>
              <span className="text-sm font-medium block">Appearance</span>
              <span className="text-xs text-[#5d6e67] dark:text-[#91a09a]">
                Soft sage daylight or warm dark slate
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#f1f4f0] dark:bg-[#232b27]">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  settings.theme === 'light'
                    ? 'bg-white text-[#18221e] shadow-xs'
                    : 'text-[#556660] dark:text-[#98a6a0] hover:text-[#18221e] dark:hover:text-[#edf2ee]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  settings.theme === 'dark'
                    ? 'bg-[#141816] text-[#edf2ee] shadow-xs'
                    : 'text-[#556660] dark:text-[#98a6a0] hover:text-[#18221e] dark:hover:text-[#edf2ee]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dark</span>
              </button>
            </div>
          </div>

          {/* Sound Chimes */}
          <div className="py-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <span className="text-sm font-medium block">Gentle Sound Chimes</span>
              <span className="text-xs text-[#5d6e67] dark:text-[#91a09a]">
                Play a soft tone when breaks begin and end
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onTestSound}
                className="min-h-[44px] px-3 py-2 rounded-lg text-xs font-medium text-[#3a4a44] dark:text-[#c2cdc8] bg-[#f1f4f0] dark:bg-[#232b27] hover:bg-[#e5ebe6] dark:hover:bg-[#2c3631] transition-colors whitespace-nowrap shrink-0"
              >
                Test
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={settings.soundEnabled}
                aria-label="Toggle sound chimes"
                onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                className={`min-h-[44px] px-3.5 py-2 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  settings.soundEnabled
                    ? 'bg-[#2b7a67] dark:bg-[#57b89f] text-white dark:text-[#0f1714]'
                    : 'bg-[#f1f4f0] dark:bg-[#232b27] text-[#556660] dark:text-[#98a6a0]'
                }`}
              >
                {settings.soundEnabled ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Off</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Browser Notifications */}
          <div className="py-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <span className="text-sm font-medium block">Desktop Notifications</span>
              <span className="text-xs text-[#5d6e67] dark:text-[#91a09a]">
                {notificationPermission === 'unsupported'
                  ? 'Not supported in this browser'
                  : notificationPermission === 'denied'
                  ? 'Blocked in browser site settings'
                  : notificationPermission === 'granted'
                  ? 'Permission granted'
                  : 'Prompt when break starts or ends'}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {notificationPermission === 'default' && (
                <button
                  type="button"
                  onClick={onRequestNotifications}
                  className="min-h-[44px] px-3 py-2 rounded-lg text-xs font-medium text-[#3a4a44] dark:text-[#c2cdc8] bg-[#f1f4f0] dark:bg-[#232b27] hover:bg-[#e5ebe6] dark:hover:bg-[#2c3631] transition-colors whitespace-nowrap shrink-0"
                >
                  Allow
                </button>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={settings.notificationsEnabled}
                aria-label="Toggle desktop notifications"
                disabled={notificationPermission === 'unsupported'}
                onClick={() => {
                  if (!settings.notificationsEnabled && notificationPermission === 'default') {
                    onRequestNotifications();
                  } else {
                    onUpdateSettings({ notificationsEnabled: !settings.notificationsEnabled });
                  }
                }}
                className={`min-h-[44px] px-3.5 py-2 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                  settings.notificationsEnabled && notificationPermission === 'granted'
                    ? 'bg-[#2b7a67] dark:bg-[#57b89f] text-white dark:text-[#0f1714]'
                    : 'bg-[#f1f4f0] dark:bg-[#232b27] text-[#556660] dark:text-[#98a6a0]'
                }`}
              >
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {settings.notificationsEnabled && notificationPermission === 'granted'
                    ? 'On'
                    : 'Off'}
                </span>
              </button>
            </div>
          </div>

          {/* Auto-start cycle */}
          <div className="py-5 flex items-center justify-between gap-4">
            <div>
              <span className="text-sm font-medium block">Auto-Alternate Sessions</span>
              <span className="text-xs text-[#5d6e67] dark:text-[#91a09a]">
                Automatically begin the next session when a timer finishes
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.autoStartNext}
              aria-label="Toggle auto-alternate sessions"
              onClick={() => onUpdateSettings({ autoStartNext: !settings.autoStartNext })}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                settings.autoStartNext
                  ? 'bg-[#2b7a67] dark:bg-[#57b89f] text-white dark:text-[#0f1714]'
                  : 'bg-[#f1f4f0] dark:bg-[#232b27] text-[#556660] dark:text-[#98a6a0]'
              }`}
            >
              {settings.autoStartNext ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        {/* Footer utility actions */}
        <div className="pt-5 mt-2 border-t border-[#eaeeea] dark:border-[#27302b] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetTodayStats}
              className="min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium text-[#64756f] dark:text-[#94a39d] hover:text-[#18221e] dark:hover:text-[#edf2ee] hover:bg-[#f1f4f0] dark:hover:bg-[#232b27] transition-colors whitespace-nowrap shrink-0"
            >
              Clear Today’s Count
            </button>
            <button
              type="button"
              onClick={onResetDefaults}
              className="min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-medium text-[#64756f] dark:text-[#94a39d] hover:text-[#18221e] dark:hover:text-[#edf2ee] hover:bg-[#f1f4f0] dark:hover:bg-[#232b27] transition-colors whitespace-nowrap shrink-0"
            >
              Reset Defaults
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-xl text-sm font-medium bg-[#18221e] dark:bg-[#edf2ee] text-white dark:text-[#141816] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
