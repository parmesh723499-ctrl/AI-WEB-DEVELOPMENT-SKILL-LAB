import React from 'react';
import { DailyTrackerState } from '../types';
import { getLocalDateString } from '../utils/storage';

interface DailyTrackerPanelProps {
  tracker: DailyTrackerState;
  dailyGoal: number;
  workMinutes: number;
  breakSeconds: number;
}

export const DailyTrackerPanel: React.FC<DailyTrackerPanelProps> = ({
  tracker,
  dailyGoal,
  workMinutes,
  breakSeconds,
}) => {
  const goalProgress = dailyGoal > 0 ? Math.min(100, Math.round((tracker.breaksToday / dailyGoal) * 100)) : 0;
  const focusMinutesToday = Math.floor(tracker.focusSecondsToday / 60);

  // Build last 7 days array (oldest -> today)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateKey = getLocalDateString(d);
    const weekday = d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2);
    const count = dateKey === tracker.todayDate ? tracker.breaksToday : tracker.history[dateKey] ?? 0;
    return {
      dateKey,
      weekday,
      count,
      isToday: dateKey === tracker.todayDate,
    };
  });

  const maxHistoryCount = Math.max(dailyGoal, ...last7Days.map((d) => d.count), 1);

  return (
    <section
      aria-labelledby="daily-tracker-heading"
      className="bg-white dark:bg-[#1a201d] border border-[#dfe5e0] dark:border-[#2a332e] rounded-2xl p-6 sm:p-7"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="daily-tracker-heading"
          className="text-base font-semibold text-[#18221e] dark:text-[#edf2ee]"
        >
          Today’s Eye Care
        </h2>
        <span className="text-xs text-[#5d6e67] dark:text-[#91a09a] tabular-nums">
          {tracker.currentStreak} {tracker.currentStreak === 1 ? 'day' : 'days'} streak
        </span>
      </div>

      {/* Primary stats separated cleanly by hairline divider, no nested boxes */}
      <div className="mt-5 grid grid-cols-2 gap-6 pb-6 border-b border-[#eaeeea] dark:border-[#262f2b]">
        <div>
          <div className="text-xs font-medium text-[#5d6e67] dark:text-[#93a29c]">
            Breaks Completed
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-3xl font-semibold tabular-nums text-[#18221e] dark:text-[#edf2ee]">
              {tracker.breaksToday}
            </span>
            <span className="text-sm font-mono tabular-nums text-[#6d7e77] dark:text-[#86958f]">
              / {dailyGoal}
            </span>
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-[#5d6e67] dark:text-[#93a29c]">
            Focus Logged
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-3xl font-semibold tabular-nums text-[#18221e] dark:text-[#edf2ee]">
              {focusMinutesToday}
            </span>
            <span className="text-sm text-[#6d7e77] dark:text-[#86958f]">min</span>
          </div>
        </div>
      </div>

      {/* Daily goal progress bar */}
      <div className="py-5 border-b border-[#eaeeea] dark:border-[#262f2b]">
        <div className="flex items-center justify-between text-xs text-[#556660] dark:text-[#97a6a0]">
          <span>Daily goal progress</span>
          <span className="font-mono tabular-nums">{goalProgress}%</span>
        </div>
        <div
          className="mt-2.5 h-2 w-full rounded-full bg-[#e8ede9] dark:bg-[#252e2a] overflow-hidden"
          role="progressbar"
          aria-valuenow={tracker.breaksToday}
          aria-valuemin={0}
          aria-valuemax={dailyGoal}
          aria-label="Daily breaks goal progress"
        >
          <div
            className="h-full rounded-full bg-[#2b7a67] dark:bg-[#57b89f] transition-[width] duration-300 ease-out"
            style={{ width: `${goalProgress}%` }}
          />
        </div>
      </div>

      {/* 7-day consistency bars */}
      <div className="pt-5">
        <div className="flex items-center justify-between text-xs text-[#556660] dark:text-[#97a6a0]">
          <span>Last 7 days</span>
          <span className="tabular-nums">
            {workMinutes}m work · {breakSeconds}s rest
          </span>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-2 items-end h-20">
          {last7Days.map((day) => {
            const heightPct = day.count > 0 ? Math.max(14, Math.round((day.count / maxHistoryCount) * 100)) : 6;
            return (
              <div key={day.dateKey} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[11px] font-mono tabular-nums text-[#677872] dark:text-[#8c9b95]">
                  {day.count > 0 ? day.count : ''}
                </span>
                <div className="w-full flex items-end justify-center h-10">
                  <div
                    className={`w-full max-w-[22px] rounded-t-md transition-all duration-300 ${
                      day.count === 0
                        ? 'bg-[#e6ebe7] dark:bg-[#242c28]'
                        : day.isToday
                        ? 'bg-[#2b7a67] dark:bg-[#57b89f]'
                        : 'bg-[#8fbab0] dark:bg-[#3a6b5f]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`${day.dateKey}: ${day.count} breaks`}
                  />
                </div>
                <span
                  className={`text-[11px] ${
                    day.isToday
                      ? 'font-semibold text-[#18221e] dark:text-[#edf2ee]'
                      : 'text-[#677872] dark:text-[#8c9b95]'
                  }`}
                >
                  {day.weekday}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
