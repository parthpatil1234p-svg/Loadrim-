'use client';

import React from 'react';
import { AlertTriangle, Clock, ArrowRight, Split, Calendar, ShieldCheck } from 'lucide-react';
import { CheckTaskResult, TradeoffOption } from '@/types';
import { formatMinutesToHours } from '@/lib/utils';

interface TradeoffModalProps {
  isOpen: boolean;
  onClose: () => void;
  checkResult: CheckTaskResult | null;
  proposedTask: {
    title: string;
    estimatedMinutes: number;
    category: string;
    priority: 'P1' | 'P2' | 'P3';
    scheduledDate: string;
  } | null;
  onResolve: (action: 'DEFER' | 'MICRO_SPLIT' | 'PUSH_DEADLINE', option: TradeoffOption) => Promise<void>;
}

export const TradeoffModal: React.FC<TradeoffModalProps> = ({
  isOpen,
  onClose,
  checkResult,
  proposedTask,
  onResolve,
}) => {
  if (!isOpen || !checkResult || !proposedTask) return null;

  const { overflowMinutes = 0, calibratedMinutes, tradeoffOptions = [] } = checkResult;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-lg bg-slate-900 border border-rose-900/60 rounded-3xl p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-2xl bg-rose-950/80 text-rose-400 border border-rose-800/60">
            <AlertTriangle className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-white tracking-tight">
              Hard Rim Breach (+{overflowMinutes}m Over)
            </h3>
            <p className="text-xs text-rose-300">
              Adding &quot;{proposedTask.title}&quot; ({calibratedMinutes}m) overflows today&apos;s capacity.
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-400 mb-5 leading-relaxed bg-slate-950 p-3 rounded-2xl border border-slate-800">
          Loadrim forbids silent overload. To maintain sustainable momentum and prevent burnout, choose
          one trade-off below to balance today&apos;s rim:
        </p>

        {/* Trade-Off Options List */}
        <div className="space-y-3 mb-6">
          {tradeoffOptions.map((opt, idx) => {
            const isSplit = opt.type === 'MICRO_SPLIT';
            return (
              <button
                key={idx}
                onClick={() => onResolve(opt.type, opt)}
                className={`w-full p-4 rounded-2xl border text-left transition-all relative group cursor-pointer ${
                  isSplit
                    ? 'bg-cyan-950/40 border-cyan-500/80 hover:bg-cyan-950/60 shadow-lg shadow-cyan-950/20'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 hover:bg-slate-800/60'
                }`}
              >
                {isSplit && (
                  <span className="absolute -top-2.5 right-4 px-2 py-0.5 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                    Recommended
                  </span>
                )}

                <div className="flex items-start gap-3">
                  <div
                    className={`p-2 rounded-xl mt-0.5 ${
                      isSplit
                        ? 'bg-cyan-900/60 text-cyan-300'
                        : opt.type === 'DEFER'
                        ? 'bg-amber-950 text-amber-300'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {isSplit ? (
                      <Split className="w-4 h-4" />
                    ) : opt.type === 'DEFER' ? (
                      <Clock className="w-4 h-4" />
                    ) : (
                      <Calendar className="w-4 h-4" />
                    )}
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                        {opt.label}
                      </h4>
                      <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all" />
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-normal">{opt.description}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer cancel */}
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="text-xs font-semibold text-slate-400 hover:text-white px-4 py-2 rounded-xl transition-colors"
          >
            Cancel &amp; Don&apos;t Add
          </button>
        </div>
      </div>
    </div>
  );
};
