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

  if (!isThrottled && consecutiveOverruns === 0 && consecutiveLateNights === 0 && activeCalibrations.length === 0) {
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
      className={`w-full p-4 rounded-2xl border transition-all ${
        isThrottled
          ? 'bg-purple-950/40 border-purple-800/80 shadow-lg shadow-purple-950/20'
          : 'bg-slate-900/60 border-slate-800'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-start gap-3 flex-1">
          <div
            className={`p-2 rounded-xl flex-shrink-0 ${
              isThrottled ? 'bg-purple-900/60 text-purple-300' : 'bg-slate-800 text-slate-400'
            }`}
          >
            {isThrottled ? (
              <ShieldAlert className="w-5 h-5 text-purple-400" aria-hidden="true" />
            ) : (
              <AlertOctagon className="w-5 h-5 text-amber-400" aria-hidden="true" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-200">
                {isThrottled ? 'Burnout Guard Active (-20% Capacity Cap)' : 'Drift & Calibration Telemetry'}
              </h4>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                {consecutiveOverruns > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full ${
                      consecutiveOverruns >= 2
                        ? 'bg-rose-950/60 text-rose-400 border border-rose-800/60'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    Overruns: {consecutiveOverruns}/3
                  </span>
                )}
                {consecutiveLateNights > 0 && (
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-950/60 text-indigo-300 border border-indigo-800/60">
                    <Moon className="w-3 h-3" aria-hidden="true" /> {consecutiveLateNights}/2
                  </span>
                )}
                {activeCalibrations.map((c) => (
                  <span
                    key={c.category}
                    className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-950/60 text-cyan-300 border border-cyan-800/60"
                    title={`Based on ${c.sampleCount} logged tasks`}
                  >
                    <Gauge className="w-3 h-3" aria-hidden="true" />
                    {c.category}: {c.multiplier}x
                  </span>
                ))}
              </div>
            </div>

            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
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
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-purple-900/60 hover:bg-purple-800/70 border border-purple-700/60 text-purple-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer flex-shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{resetting ? 'Resetting...' : 'Reset Guard'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
