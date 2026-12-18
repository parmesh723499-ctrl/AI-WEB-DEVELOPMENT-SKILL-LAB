import React from 'react';
import { TimerMode } from '../types';

interface CircularTimerRingProps {
  mode: TimerMode;
  secondsLeft: number;
  totalSeconds: number;
  isRunning: boolean;
  formattedTime: string;
  nextLabel: string;
}

export const CircularTimerRing: React.FC<CircularTimerRingProps> = ({
  mode,
  secondsLeft,
  totalSeconds,
  isRunning,
  formattedTime,
  nextLabel,
}) => {
  const size = 320;
  const strokeWidth = 10;
  const center = size / 2;
  const radius = center - strokeWidth * 2;
  const circumference = 2 * Math.PI * radius;

  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, secondsLeft / totalSeconds)) : 0;
  const strokeDashoffset = circumference * (1 - progress);

  const isWork = mode === 'work';

  // Subtle clock tick marks around the perimeter
  const ticks = Array.from({ length: 60 }, (_, idx) => {
    const angle = (idx * 6 * Math.PI) / 180;
    const isMajor = idx % 5 === 0;
    const innerR = radius + 11;
    const outerR = radius + (isMajor ? 17 : 14);
    return {
      x1: center + innerR * Math.cos(angle),
      y1: center + innerR * Math.sin(angle),
      x2: center + outerR * Math.cos(angle),
      y2: center + outerR * Math.sin(angle),
      isMajor,
    };
  });

  return (
    <div className="relative flex items-center justify-center w-full max-w-[320px] aspect-square mx-auto select-none">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full h-full -rotate-90"
        role="img"
        aria-label={`${isWork ? 'Work session' : 'Break session'} countdown: ${formattedTime} remaining`}
      >
        {/* Subtle outer dial ticks */}
        <g aria-hidden="true">
          {ticks.map((tick, idx) => (
            <line
              key={idx}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke="currentColor"
              strokeWidth={tick.isMajor ? 1.5 : 1}
              className={
                tick.isMajor
                  ? 'text-[#c9d2cc] dark:text-[#35403b]'
                  : 'text-[#dfe5e0] dark:text-[#27302c]'
              }
            />
          ))}
        </g>

        {/* Background track ring */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-[#e3e9e4] dark:text-[#252d29]"
        />

        {/* Active countdown progress ring */}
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
          className={`transition-[stroke-dashoffset,color] duration-300 ease-out ${
            isWork
              ? 'text-[#2b7a67] dark:text-[#57b89f]'
              : 'text-[#397396] dark:text-[#6aa8cc]'
          }`}
        />
      </svg>

      {/* Center readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
        <span className="text-xs font-medium tracking-wide text-[#556660] dark:text-[#98a6a0]">
          {isWork ? 'Focus Session' : 'Eye Rest'}
          <span aria-hidden="true" className="mx-1.5">
            ·
          </span>
          {isRunning ? 'Active' : 'Paused'}
        </span>

        <div
          className="mt-2 font-mono text-5xl sm:text-6xl font-semibold tracking-tight tabular-nums text-[#17211d] dark:text-[#eef3ef]"
          aria-live="off"
        >
          {formattedTime}
        </div>

        <span className="mt-2.5 text-xs text-[#61726c] dark:text-[#8d9b95] whitespace-nowrap">
          {nextLabel}
        </span>
      </div>
    </div>
  );
};
