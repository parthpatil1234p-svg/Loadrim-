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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--rim-breach-border)] rounded-[var(--radius-outer)] p-6 shadow-2xl relative">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-[var(--radius-inner)] bg-[var(--rim-breach-soft)] text-[var(--rim-breach)] border border-[var(--rim-breach-border)]">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h3 id="tradeoff-modal-title" className="text-xl font-extrabold text-[var(--text-primary)] tracking-tight">
              Hard Rim Breach (+{overflowMinutes}m Over)
            </h3>
            <p className="text-xs text-[var(--rim-breach)]">
              Adding &quot;{proposedTask.title}&quot; ({calibratedMinutes}m) overflows today&apos;s capacity.
            </p>
          </div>
        </div>

        <p className="text-xs text-[var(--text-muted)] mb-5 leading-relaxed bg-[var(--bg-inset)] p-3 rounded-[var(--radius-inner)] border border-[var(--border-subtle)]">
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
                className={`w-full p-4 rounded-[var(--radius-inner)] border text-left transition-colors relative group cursor-pointer disabled:opacity-50 ${
                  isSplit
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] hover:border-[var(--accent)]'
                    : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {isSplit && (
                  <span className="absolute -top-2.5 right-4 px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--accent)] text-[var(--accent-fg)] text-[10px] font-black uppercase tracking-wider">
                    Recommended
                  </span>
                )}

                <div className="flex items-start gap-3">
                  <div
                    className={`p-2 rounded-[var(--radius-control)] mt-0.5 ${
                      isSplit
                        ? 'bg-[var(--bg-surface)] text-[var(--accent)] border border-[var(--accent-border)]'
                        : opt.type === 'DEFER'
                        ? 'bg-[var(--bg-surface)] text-[var(--rim-caution)] border border-[var(--border-subtle)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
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
                      <h4 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                        <span className="text-xs font-mono text-[var(--text-muted)] mr-2">[{idx + 1}]</span>
                        {opt.label}
                      </h4>
                      <ArrowRight
                        className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-1 leading-normal">{opt.description}</p>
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
            className="min-h-[44px] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] px-4 py-2 rounded-[var(--radius-control)] transition-colors cursor-pointer"
          >
            Cancel &amp; Don&apos;t Add
          </button>
        </div>
      </div>
    </div>
  );
};
