'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Zap, AlertTriangle, ShieldCheck } from 'lucide-react';
import { CapacityState } from '@/types';
import { formatMinutesToHours } from '@/lib/utils';

interface RimMeterProps {
  capacity: CapacityState;
  onOpenSettings: () => void;
  draftMinutes?: number;
  draftActive?: boolean;
}

const DIAL_TICKS = Array.from({ length: 24 }, (_, idx) => idx);

export const RimMeter: React.FC<RimMeterProps> = ({
  capacity,
  onOpenSettings,
  draftMinutes = 0,
  draftActive = false,
}) => {
  const {
    effectiveCapacityMinutes,
    committedMinutes,
    remainingMinutes,
    rimPercentage,
    status,
    availableHours,
    focusFactor,
  } = capacity;

  const size = 256;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2 - 8;
  const circumference = 2 * Math.PI * radius;
  const clampedPercentage = Math.min(rimPercentage, 100);
  const strokeDashoffset = circumference - (clampedPercentage / 100) * circumference;

  // Live Ghost Preview when user is drafting a task
  const showPreview = draftActive && draftMinutes > 0 && effectiveCapacityMinutes > 0;
  const projectedTotal = committedMinutes + (showPreview ? draftMinutes : 0);
  const projectedPct = effectiveCapacityMinutes > 0
    ? Math.min((projectedTotal / effectiveCapacityMinutes) * 100, 100)
    : 100;
  const previewWouldBreach = showPreview && projectedTotal > effectiveCapacityMinutes;
  const previewOverflow = Math.max(0, projectedTotal - effectiveCapacityMinutes);
  const previewRemaining = Math.max(0, effectiveCapacityMinutes - projectedTotal);
  const previewArcLength = showPreview
    ? Math.max(0, ((projectedPct - clampedPercentage) / 100) * circumference)
    : 0;
  const previewDashOffset = -(clampedPercentage / 100) * circumference;

  const statusColor =
    status === 'BREACHED'
      ? 'var(--rim-breach)'
      : status === 'CAUTION'
      ? 'var(--rim-caution)'
      : 'var(--rim-safe)';

  const previewColor = previewWouldBreach ? 'var(--rim-breach)' : 'var(--accent)';

  return (
    <section
      aria-label="Daily Capacity Rim Meter"
      className="relative flex flex-col items-center justify-center p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-outer)] shadow-[var(--shadow-card)]"
    >
      {/* Header Row */}
      <div className="w-full flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: statusColor }}
            aria-hidden="true"
          />
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Daily Rim Status
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Configure available hours and focus factor"
          className="min-h-[44px] text-xs px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--bg-inset)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors flex items-center gap-1.5 cursor-pointer font-mono tabular-nums"
        >
          <Zap className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
          <span>{availableHours}h @ {(focusFactor * 100).toFixed(0)}%</span>
        </button>
      </div>

      {/* Radial Capacity Gauge */}
      <div
        className="relative flex items-center justify-center my-1"
        role="progressbar"
        aria-valuenow={Math.round(clampedPercentage)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Daily rim load ${rimPercentage}%`}
      >
        <svg width={size} height={size} className="transform -rotate-90" aria-hidden="true">
          {/* Precision Calibration Dial Ticks */}
          {DIAL_TICKS.map((tick) => {
            const angle = (tick / DIAL_TICKS.length) * 360;
            const isCautionTick = tick === 19; // ~80%
            const isRimGateTick = tick === 0; // 100% top gate
            const outerR = radius + 12;
            const innerR = isRimGateTick || isCautionTick ? radius + 5 : radius + 8;
            const rad = (angle * Math.PI) / 180;
            const cx = size / 2;
            const cy = size / 2;
            return (
              <line
                key={tick}
                x1={cx + innerR * Math.cos(rad)}
                y1={cy + innerR * Math.sin(rad)}
                x2={cx + outerR * Math.cos(rad)}
                y2={cy + outerR * Math.sin(rad)}
                stroke={
                  isRimGateTick
                    ? 'var(--rim-breach)'
                    : isCautionTick
                    ? 'var(--rim-caution)'
                    : 'var(--border-strong)'
                }
                strokeWidth={isRimGateTick || isCautionTick ? 2 : 1}
                strokeOpacity={isRimGateTick || isCautionTick ? 0.9 : 0.45}
              />
            );
          })}

          {/* Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="var(--border-subtle)"
            strokeWidth={strokeWidth}
            fill="transparent"
          />

          {/* Live Draft Preview Arc */}
          {showPreview && previewArcLength > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={previewColor}
              strokeOpacity={0.45}
              strokeWidth={strokeWidth}
              fill="transparent"
              strokeDasharray={`${previewArcLength} ${circumference}`}
              strokeDashoffset={previewDashOffset}
              strokeLinecap="butt"
            />
          )}

          {/* Committed Load Arc */}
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
            transition={{ duration: 0.65, ease: 'easeOut' }}
          />
        </svg>

        {/* Center Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
          {status === 'BREACHED' ? (
            <div className="flex flex-col items-center">
              <AlertTriangle className="w-7 h-7 text-[var(--rim-breach)] mb-1" aria-hidden="true" />
              <span className="text-xl font-black text-[var(--rim-breach)] tracking-tight">
                RIM LOCKED
              </span>
              <span className="text-xs text-[var(--text-muted)] font-medium">Over Capacity</span>
            </div>
          ) : (
            <>
              <span className="text-4xl font-extrabold tracking-tight text-[var(--text-primary)] font-mono tabular-nums leading-none">
                {formatMinutesToHours(remainingMinutes)}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mt-1.5">
                Safe Remaining
              </span>
              <span className="text-xs text-[var(--text-secondary)] font-mono tabular-nums mt-0.5">
                {committedMinutes}m / {effectiveCapacityMinutes}m
              </span>
            </>
          )}
        </div>
      </div>

      {/* Live Preview Banner when drafting */}
      {showPreview ? (
        <div
          className={`w-full mt-2 px-3 py-2 rounded-[var(--radius-control)] border text-xs font-medium flex items-center justify-between gap-2 ${
            previewWouldBreach
              ? 'bg-[var(--rim-breach-soft)] border-[var(--rim-breach-border)] text-[var(--rim-breach)]'
              : 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
          }`}
        >
          <span className="flex items-center gap-1.5">
            {previewWouldBreach ? (
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
            )}
            <span>
              {previewWouldBreach
                ? `Draft (+${draftMinutes}m) breaches rim by ${previewOverflow}m`
                : `Draft (+${draftMinutes}m) fits safely`}
            </span>
          </span>
          <span className="font-mono tabular-nums font-bold">
            {previewWouldBreach ? 'Gate Active' : `${formatMinutesToHours(previewRemaining)} left`}
          </span>
        </div>
      ) : (
        /* Linear Threshold Meter */
        <div className="w-full mt-2">
          <div className="relative h-2 w-full rounded-full bg-[var(--bg-inset)] border border-[var(--border-subtle)] overflow-hidden">
            <div
              className="h-full transition-all duration-500 rounded-full"
              style={{ width: `${clampedPercentage}%`, backgroundColor: statusColor }}
            />
            <div
              className="absolute top-0 bottom-0 w-px bg-[var(--rim-caution)] opacity-70"
              style={{ left: '80%' }}
              title="80% Caution Threshold"
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-[var(--text-muted)] mt-1">
            <span>0%</span>
            <span>80% Caution</span>
            <span>100% Rim</span>
          </div>
        </div>
      )}

      {/* Bottom Breakdown */}
      <div className="w-full grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-[var(--border-subtle)] text-center">
        <div className="flex flex-col items-center">
          <span className="text-[11px] text-[var(--text-muted)]">Total Cap</span>
          <span className="text-sm font-bold text-[var(--text-primary)] font-mono tabular-nums">
            {formatMinutesToHours(effectiveCapacityMinutes)}
          </span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[11px] text-[var(--text-muted)]">Committed</span>
          <span
            className="text-sm font-bold font-mono tabular-nums"
            style={{ color: statusColor }}
          >
            {formatMinutesToHours(committedMinutes)}
          </span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[11px] text-[var(--text-muted)]">Rim Load</span>
          <span className="text-sm font-bold text-[var(--text-primary)] font-mono tabular-nums">
            {rimPercentage}%
          </span>
        </div>
      </div>
    </section>
  );
};
