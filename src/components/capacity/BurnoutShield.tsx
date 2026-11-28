'use client';

import React from 'react';
import { ShieldAlert, Moon, AlertOctagon } from 'lucide-react';
import { CapacityState } from '@/types';

interface BurnoutShieldProps {
  capacity: CapacityState;
}

export const BurnoutShield: React.FC<BurnoutShieldProps> = ({ capacity }) => {
  const { burnoutGuard } = capacity;
  const { isThrottled, consecutiveOverruns, consecutiveLateNights, warning } = burnoutGuard;

  if (!isThrottled && consecutiveOverruns === 0 && consecutiveLateNights === 0) {
    return null;
  }

  return (
    <div
      className={`w-full p-4 rounded-2xl border transition-all ${
        isThrottled
          ? 'bg-purple-950/40 border-purple-800/80 shadow-lg shadow-purple-950/20'
          : 'bg-slate-900/60 border-slate-800'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`p-2 rounded-xl ${
            isThrottled ? 'bg-purple-900/60 text-purple-300' : 'bg-slate-800 text-slate-400'
          }`}
        >
          {isThrottled ? (
            <ShieldAlert className="w-5 h-5 text-purple-400" />
          ) : (
            <AlertOctagon className="w-5 h-5 text-amber-400" />
          )}
        </div>

        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-200">
              {isThrottled ? 'Burnout Guard Active (-20% Capacity Cap)' : 'Drift & Overrun Monitor'}
            </h4>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span
                className={`px-2 py-0.5 rounded-full ${
                  consecutiveOverruns >= 2
                    ? 'bg-rose-950/60 text-rose-400 border border-rose-800/60'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                Overruns: {consecutiveOverruns}/3
              </span>
              {consecutiveLateNights > 0 && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-950/60 text-indigo-300 border border-indigo-800/60">
                  <Moon className="w-3 h-3" /> {consecutiveLateNights}/2
                </span>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            {warning ||
              'Loadrim monitors consecutive time overruns and late-night logging to protect you from silent cognitive exhaustion.'}
          </p>
        </div>
      </div>
    </div>
  );
};
