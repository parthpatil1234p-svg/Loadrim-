'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, Zap, Clock, AlertTriangle } from 'lucide-react';
import { CapacityState } from '@/types';
import { formatMinutesToHours } from '@/lib/utils';

interface RimMeterProps {
  capacity: CapacityState;
  onOpenSettings: () => void;
}

export const RimMeter: React.FC<RimMeterProps> = ({ capacity, onOpenSettings }) => {
  const {
    baseCapacityMinutes,
    effectiveCapacityMinutes,
    committedMinutes,
    remainingMinutes,
    rimPercentage,
    status,
    availableHours,
    focusFactor,
  } = capacity;

  // SVG Radial constants
  const size = 260;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPercentage = Math.min(rimPercentage, 100);
  const strokeDashoffset = circumference - (clampedPercentage / 100) * circumference;

  // Status-dependent visual colors
  const statusColor =
    status === 'BREACHED'
      ? 'var(--color-breach, #ef4444)'
      : status === 'CAUTION'
      ? 'var(--color-caution, #f59e0b)'
      : 'var(--color-safe, #10b981)';

  const glowShadow =
    status === 'BREACHED'
      ? '0 0 35px rgba(239, 68, 68, 0.4)'
      : status === 'CAUTION'
      ? '0 0 30px rgba(245, 158, 11, 0.3)'
      : '0 0 30px rgba(16, 185, 129, 0.3)';

  return (
    <div className="relative flex flex-col items-center justify-center p-6 bg-slate-900/80 border border-slate-800 rounded-3xl backdrop-blur-xl shadow-2xl">
      {/* Gauge Header */}
      <div className="w-full flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div
            className="w-2.5 h-2.5 rounded-full animate-pulse"
            style={{ backgroundColor: statusColor }}
          />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Daily Rim Status
          </span>
        </div>
        <button
          onClick={onOpenSettings}
          className="text-xs px-2.5 py-1 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/60 transition-colors flex items-center gap-1.5"
        >
          <Zap className="w-3 h-3 text-cyan-400" />
          <span>{availableHours}h @ {(focusFactor * 100).toFixed(0)}%</span>
        </button>
      </div>

      {/* SVG Radial Arc */}
      <div className="relative flex items-center justify-center my-2">
        <svg
          width={size}
          height={size}
          className="transform -rotate-90 transition-all duration-700 ease-out"
          style={{ filter: `drop-shadow(${glowShadow})` }}
        >
          {/* Background Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="rgba(255, 255, 255, 0.06)"
            strokeWidth={strokeWidth}
            fill="transparent"
          />

          {/* Liquid Capacity Fill */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={statusColor}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        </svg>

        {/* Center Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
          {status === 'BREACHED' ? (
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="flex flex-col items-center"
            >
              <AlertTriangle className="w-8 h-8 text-rose-500 mb-1" />
              <span className="text-2xl font-black text-rose-400 tracking-tight">RIM LOCKED</span>
              <span className="text-xs text-rose-300 font-medium">Over Capacity</span>
            </motion.div>
          ) : (
            <>
              <span className="text-4xl font-extrabold tracking-tight text-white font-mono">
                {formatMinutesToHours(remainingMinutes)}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mt-1">
                Safe Remaining
              </span>
              <span className="text-[11px] text-slate-500 font-mono mt-0.5">
                {committedMinutes}m / {effectiveCapacityMinutes}m
              </span>
            </>
          )}
        </div>
      </div>

      {/* Bottom Capacity Breakdown */}
      <div className="w-full grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-800/80 text-center">
        <div className="flex flex-col items-center">
          <span className="text-[11px] text-slate-400">Total Cap</span>
          <span className="text-sm font-bold text-slate-200 font-mono">
            {formatMinutesToHours(effectiveCapacityMinutes)}
          </span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[11px] text-slate-400">Committed</span>
          <span
            className="text-sm font-bold font-mono"
            style={{ color: statusColor }}
          >
            {formatMinutesToHours(committedMinutes)}
          </span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[11px] text-slate-400">Rim Load</span>
          <span className="text-sm font-bold text-slate-200 font-mono">
            {rimPercentage}%
          </span>
        </div>
      </div>
    </div>
  );
};
