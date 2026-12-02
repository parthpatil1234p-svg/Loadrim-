'use client';

import React, { useState } from 'react';
import { ShieldAlert, Moon, AlertOctagon, RotateCcw, Gauge } from 'lucide-react';
import { CapacityState } from '@/types';

interface BurnoutShieldProps {
  capacity: CapacityState;
  onResetGuard?: () => Promise<void>;
}

export const BurnoutShield: React.FC<BurnoutShieldProps> = ({ capacity, onResetGuard }) => {
  const [resetting, setResetting] = useState(false);
  const { burnoutGuard, calibrations = [] } = capacity;
  const { isThrottled, consecutiveOverruns, consecutiveLateNights, warning } = burnoutGuard;

  const activeCalibrations = calibrations.filter((c) => c.multiplier > 1.0);

  if (
    !isThrottled &&
    consecutiveOverruns === 0 &&
    consecutiveLateNights === 0 &&
    activeCalibrations.length === 0
  ) {
    return null;
  }

  const handleReset = async () => {
    if (!onResetGuard || resetting) return;
    setResetting(true);
    try {
      await onResetGuard();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`w-full p-4 rounded-[var(--radius-outer)] border transition-colors ${
        isThrottled
          ? 'bg-[var(--burnout-soft)] border-[var(--burnout-border)]'
          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-start gap-3 flex-1">
          <div
            className={`p-2 rounded-[var(--radius-control)] flex-shrink-0 ${
              isThrottled
                ? 'bg-[var(--burnout-soft)] text-[var(--burnout-fg)] border border-[var(--burnout-border)]'
                : 'bg-[var(--bg-inset)] text-[var(--rim-caution)] border border-[var(--border-subtle)]'
            }`}
          >
            {isThrottled ? (
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            ) : (
              <AlertOctagon className="w-5 h-5" aria-hidden="true" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[var(--text-primary)]">
                {isThrottled
                  ? 'Burnout Guard Active (-20% Capacity Cap)'
                  : 'Drift & Calibration Telemetry'}
              </h4>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
                {consecutiveOverruns > 0 && (
                  <span
                    className={`px-2.5 py-0.5 rounded-[var(--radius-control)] border ${
                      consecutiveOverruns >= 2
                        ? 'bg-[var(--rim-breach-soft)] text-[var(--rim-breach)] border-[var(--rim-breach-border)]'
                        : 'bg-[var(--bg-inset)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                    }`}
                  >
                    Overruns: {consecutiveOverruns}/3
                  </span>
                )}
                {consecutiveLateNights > 0 && (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-[var(--radius-control)] bg-[var(--burnout-soft)] text-[var(--burnout-fg)] border border-[var(--burnout-border)]">
                    <Moon className="w-3 h-3" aria-hidden="true" /> {consecutiveLateNights}/2
                  </span>
                )}
                {activeCalibrations.map((c) => (
                  <span
                    key={c.category}
                    className="flex items-center gap-1 px-2.5 py-0.5 rounded-[var(--radius-control)] bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)]"
                    title={`Based on ${c.sampleCount} logged tasks`}
                  >
                    <Gauge className="w-3 h-3" aria-hidden="true" />
                    {c.category}: {c.multiplier}x
                  </span>
                ))}
              </div>
            </div>

            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              {warning ||
                'Loadrim monitors consecutive overruns, late-night blocks, and category estimation drift to protect sustainable capacity.'}
            </p>
          </div>
        </div>

        {isThrottled && onResetGuard && (
          <button
            type="button"
            onClick={handleReset}
            disabled={resetting}
            className="min-h-[44px] px-4 py-2 rounded-[var(--radius-control)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--burnout-border)] text-[var(--burnout-fg)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer flex-shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{resetting ? 'Resetting...' : 'Reset Guard'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
