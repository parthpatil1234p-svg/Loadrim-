'use client';

import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { TaskItem } from '@/types';

interface CompletionModalProps {
  isOpen: boolean;
  task: TaskItem | null;
  onClose: () => void;
  onConfirmComplete: (actualMinutes: number) => Promise<void>;
}

interface CompletionModalContentProps {
  task: TaskItem;
  onClose: () => void;
  onConfirmComplete: (actualMinutes: number) => Promise<void>;
}

const CompletionModalContent: React.FC<CompletionModalContentProps> = ({
  task,
  onClose,
  onConfirmComplete,
}) => {
  const [actualMinutes, setActualMinutes] = useState(task.calibratedMinutes || 25);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const triggerConfetti = () => {
    confetti({
      particleCount: 25,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#06b6d4', '#10b981', '#38bdf8'],
    });
  };

  const handleConfirm = async () => {
    if (submitting || actualMinutes <= 0) return;
    setSubmitting(true);
    try {
      triggerConfetti();
      await onConfirmComplete(actualMinutes);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
    >
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-2xl bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 id="completion-modal-title" className="text-base font-bold text-white">
              Log Actual Duration
            </h3>
            <p className="text-xs text-slate-400">Calibrates your future capacity.</p>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800/80 mb-4">
          <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
            Task
          </span>
          <p className="text-sm font-semibold text-slate-200 truncate mt-0.5">{task.title}</p>
          <div className="text-xs text-slate-400 mt-1">
            Estimate: <span className="text-cyan-400 font-mono">{task.calibratedMinutes}m</span>
          </div>
        </div>

        <div className="mb-4">
          <label htmlFor="actual-minutes-input" className="text-xs font-semibold text-slate-300 mb-2 block">
            How long did it actually take?
          </label>
          <div className="grid grid-cols-4 gap-2 mb-3">
            {[15, 25, 45, 60].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setActualMinutes(mins)}
                className={`min-h-[44px] py-2 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer ${
                  actualMinutes === mins
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              id="actual-minutes-input"
              type="number"
              min="1"
              max="1440"
              value={actualMinutes}
              onChange={(e) => setActualMinutes(parseInt(e.target.value, 10) || 0)}
              className="w-full min-h-[44px] bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-cyan-500"
            />
            <span className="text-xs text-slate-400 font-mono">minutes</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:text-white text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting || actualMinutes <= 0}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{submitting ? 'Saving...' : 'Confirm & Log'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const CompletionModal: React.FC<CompletionModalProps> = ({
  isOpen,
  task,
  onClose,
  onConfirmComplete,
}) => {
  if (!isOpen || !task) return null;

  return (
    <CompletionModalContent
      key={task.id}
      task={task}
      onClose={onClose}
      onConfirmComplete={onConfirmComplete}
    />
  );
};
