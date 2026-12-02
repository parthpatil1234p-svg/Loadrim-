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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-outer)] p-6 shadow-2xl relative">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-[var(--radius-inner)] bg-[var(--bg-inset)] text-[var(--rim-safe)] border border-[var(--border-subtle)]">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 id="completion-modal-title" className="text-base font-bold text-[var(--text-primary)]">
              Log Actual Duration
            </h3>
            <p className="text-xs text-[var(--text-muted)]">Calibrates your future capacity.</p>
          </div>
        </div>

        <div className="p-3 rounded-[var(--radius-inner)] bg-[var(--bg-inset)] border border-[var(--border-subtle)] mb-4">
          <span className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">
            Task
          </span>
          <p className="text-sm font-semibold text-[var(--text-primary)] truncate mt-0.5">{task.title}</p>
          <div className="text-xs text-[var(--text-muted)] mt-1">
            Estimate:{' '}
            <span className="text-[var(--accent)] font-mono tabular-nums">{task.calibratedMinutes}m</span>
          </div>
        </div>

        <div className="mb-4">
          <label
            htmlFor="actual-minutes-input"
            className="text-xs font-semibold text-[var(--text-secondary)] mb-2 block"
          >
            How long did it actually take?
          </label>
          <div className="grid grid-cols-4 gap-2 mb-3">
            {[15, 25, 45, 60].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setActualMinutes(mins)}
                className={`min-h-[44px] py-2 rounded-[var(--radius-control)] text-xs font-bold font-mono tabular-nums transition-colors cursor-pointer ${
                  actualMinutes === mins
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-inset)] text-[var(--text-muted)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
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
              className="w-full min-h-[44px] bg-[var(--bg-inset)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] px-3 py-2 text-sm text-[var(--text-primary)] font-mono tabular-nums focus:outline-none focus:border-[var(--accent)]"
            />
            <span className="text-xs text-[var(--text-muted)] font-mono">minutes</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] py-2.5 rounded-[var(--radius-control)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting || actualMinutes <= 0}
            className="flex-1 min-h-[44px] py-2.5 rounded-[var(--radius-control)] bg-[var(--rim-safe)] hover:opacity-90 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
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
