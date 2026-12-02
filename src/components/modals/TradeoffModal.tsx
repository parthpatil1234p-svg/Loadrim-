'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, Clock, ArrowRight, Split, Calendar } from 'lucide-react';
import { CheckTaskResult, TradeoffOption } from '@/types';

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
  const [resolving, setResolving] = useState(false);

  const handleSelect = useCallback(
    async (opt: TradeoffOption) => {
      if (resolving) return;
      setResolving(true);
      try {
        await onResolve(opt.type, opt);
      } finally {
        setResolving(false);
      }
    },
    [onResolve, resolving]
  );

  useEffect(() => {
    if (!isOpen || !checkResult) return;
    const options = checkResult.tradeoffOptions ?? [];

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const idx = parseInt(e.key, 10) - 1;
      if (!Number.isNaN(idx) && idx >= 0 && idx < options.length) {
        void handleSelect(options[idx]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, checkResult, onClose, handleSelect]);

  if (!isOpen || !checkResult || !proposedTask) return null;

  const { overflowMinutes = 0, calibratedMinutes, tradeoffOptions = [] } = checkResult;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tradeoff-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
    >
      <div className="w-full max-w-lg bg-slate-900 border border-rose-900/60 rounded-3xl p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-2xl bg-rose-950/80 text-rose-400 border border-rose-800/60">
            <AlertTriangle className="w-6 h-6 animate-pulse" aria-hidden="true" />
          </div>
          <div>
            <h3 id="tradeoff-modal-title" className="text-xl font-extrabold text-white tracking-tight">
              Hard Rim Breach (+{overflowMinutes}m Over)
            </h3>
            <p className="text-xs text-rose-300">
              Adding &quot;{proposedTask.title}&quot; ({calibratedMinutes}m) overflows today&apos;s capacity.
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-400 mb-5 leading-relaxed bg-slate-950 p-3 rounded-2xl border border-slate-800">
          Loadrim forbids silent overload. Choose one trade-off below (or press keys 1–{tradeoffOptions.length})
          to balance today&apos;s rim:
        </p>

        <div className="space-y-3 mb-6">
          {tradeoffOptions.map((opt, idx) => {
            const isSplit = opt.type === 'MICRO_SPLIT';
            return (
              <button
                key={`${opt.type}-${idx}`}
                type="button"
                disabled={resolving}
                onClick={() => void handleSelect(opt)}
                className={`w-full p-4 rounded-2xl border text-left transition-all relative group cursor-pointer disabled:opacity-50 ${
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
                      <Split className="w-4 h-4" aria-hidden="true" />
                    ) : opt.type === 'DEFER' ? (
                      <Clock className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Calendar className="w-4 h-4" aria-hidden="true" />
                    )}
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                        <span className="text-xs font-mono text-slate-500 mr-2">[{idx + 1}]</span>
                        {opt.label}
                      </h4>
                      <ArrowRight
                        className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-normal">{opt.description}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={resolving}
            onClick={onClose}
            className="min-h-[44px] text-xs font-semibold text-slate-400 hover:text-white px-4 py-2 rounded-xl transition-colors cursor-pointer"
          >
            Cancel &amp; Don&apos;t Add
          </button>
        </div>
      </div>
    </div>
  );
};
