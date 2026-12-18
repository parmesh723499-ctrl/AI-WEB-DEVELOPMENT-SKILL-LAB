import React, { useEffect } from 'react';
import { Eye, Pause, Play, Plus, RefreshCw, SkipForward, Minimize2 } from 'lucide-react';
import { EyeCareTip } from '../types';

interface BreakOverlayProps {
  isOpen: boolean;
  secondsLeft: number;
  totalSeconds: number;
  isRunning: boolean;
  tip: EyeCareTip;
  onToggleRun: () => void;
  onSkipToWork: () => void;
  onExtendBreak: (extraSeconds: number) => void;
  onNextTip: () => void;
  onMinimize: () => void;
}

export const BreakOverlay: React.FC<BreakOverlayProps> = ({
  isOpen,
  secondsLeft,
  totalSeconds,
  isRunning,
  tip,
  onToggleRun,
  onSkipToWork,
  onExtendBreak,
  onNextTip,
  onMinimize,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onMinimize();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onMinimize]);

  if (!isOpen) return null;

  const size = 216;
  const strokeWidth = 8;
  const center = size / 2;
  const radius = center - strokeWidth * 2;
  const circumference = 2 * Math.PI * radius;
  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, secondsLeft / totalSeconds)) : 0;
  const strokeDashoffset = circumference * (1 - progress);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timeDisplay =
    mins > 0 ? `${mins}:${String(secs).padStart(2, '0')}` : `${secs}s`;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between p-6 sm:p-10 bg-[#eaf1f4] dark:bg-[#10181c] text-[#17242b] dark:text-[#e7eff3] transition-colors duration-300 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="break-overlay-title"
    >
      {/* Top quiet bar */}
      <div className="w-full max-w-2xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#3b5c6e] dark:text-[#8eb8ce]">
          <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>20-20-20 Guided Break</span>
        </div>

        <button
          type="button"
          onClick={onMinimize}
          className="min-h-[44px] px-3.5 py-2 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-[#415966] dark:text-[#9cb2be] hover:bg-[#dce7ec] dark:hover:bg-[#1b272d] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#397396]"
        >
          <Minimize2 className="w-4 h-4" aria-hidden="true" />
          <span>Minimize</span>
        </button>
      </div>

      {/* Central calming focus anchor */}
      <div className="my-auto py-8 w-full max-w-xl flex flex-col items-center text-center">
        <div className="relative flex items-center justify-center w-[216px] h-[216px]">
          {/* Soft ambient halo */}
          <div
            aria-hidden="true"
            className={`absolute inset-4 rounded-full bg-[#397396]/10 dark:bg-[#6aa8cc]/10 transition-transform duration-1000 ${
              isRunning ? 'scale-105' : 'scale-100'
            }`}
          />

          <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90" aria-hidden="true">
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-[#d3e1e8] dark:text-[#1e2d35]"
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="text-[#397396] dark:text-[#6aa8cc] transition-[stroke-dashoffset] duration-300 ease-out"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-5xl font-semibold tabular-nums tracking-tight text-[#142229] dark:text-[#eef5f8]">
              {timeDisplay}
            </span>
            <span className="mt-1 text-xs font-medium text-[#4f6977] dark:text-[#8fa7b5]">
              {isRunning ? 'Resting eyes' : 'Paused'}
            </span>
          </div>
        </div>

        <h2
          id="break-overlay-title"
          className="mt-8 text-2xl sm:text-3xl font-semibold tracking-tight text-[#132128] dark:text-[#f0f6f9] [text-wrap:balance]"
        >
          {tip.title}
        </h2>

        <p className="mt-3 text-base leading-relaxed text-[#3e5562] dark:text-[#b2c4ce] max-w-md [text-wrap:pretty]">
          {tip.instruction}
        </p>

        <p className="mt-4 text-sm font-medium text-[#397396] dark:text-[#7db6d6]">
          {tip.focusCue}
        </p>
      </div>

      {/* Bottom controls */}
      <div className="w-full max-w-xl flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onToggleRun}
          className="min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium bg-[#ffffff] dark:bg-[#1a262c] text-[#17242b] dark:text-[#e7eff3] border border-[#c9dae2] dark:border-[#2a3b44] hover:bg-[#f6fafb] dark:hover:bg-[#223038] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#397396]"
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4" aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Resume</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onExtendBreak(10)}
          className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl text-sm font-medium bg-[#ffffff] dark:bg-[#1a262c] text-[#17242b] dark:text-[#e7eff3] border border-[#c9dae2] dark:border-[#2a3b44] hover:bg-[#f6fafb] dark:hover:bg-[#223038] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#397396]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>10s</span>
        </button>

        <button
          type="button"
          onClick={onNextTip}
          className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium bg-[#ffffff] dark:bg-[#1a262c] text-[#17242b] dark:text-[#e7eff3] border border-[#c9dae2] dark:border-[#2a3b44] hover:bg-[#f6fafb] dark:hover:bg-[#223038] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#397396]"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          <span>Another Tip</span>
        </button>

        <button
          type="button"
          onClick={onSkipToWork}
          className="min-h-[44px] px-5 py-2.5 inline-flex items-center justify-center gap-2 rounded-xl text-sm font-medium bg-[#2e6787] dark:bg-[#5b9ec4] text-white dark:text-[#0d181e] hover:bg-[#255773] dark:hover:bg-[#70aed0] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#397396]"
        >
          <SkipForward className="w-4 h-4" aria-hidden="true" />
          <span>Return to Focus</span>
        </button>
      </div>
    </div>
  );
};
