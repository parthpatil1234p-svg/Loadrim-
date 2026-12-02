'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Clock, ArrowRight, Sparkles } from 'lucide-react';
import { Priority, CheckTaskResult } from '@/types';
import { getTodayDateString } from '@/lib/utils';

interface ProposedTaskPayload {
  title: string;
  estimatedMinutes: number;
  category: string;
  priority: Priority;
  scheduledDate: string;
}

interface QuickAddTaskProps {
  onCheckTask: (task: ProposedTaskPayload) => Promise<CheckTaskResult>;
  onTaskAddedDirectly: () => Promise<void>;
  onTriggerTradeoff: (result: CheckTaskResult, proposedTask: ProposedTaskPayload) => void;
  onDraftChange?: (minutes: number, active: boolean) => void;
}

const DURATION_PRESETS = [
  { label: '15m', minutes: 15 },
  { label: '25m', minutes: 25 },
  { label: '45m', minutes: 45 },
  { label: '60m', minutes: 60 },
  { label: '90m', minutes: 90 },
];

const CATEGORIES = [
  { id: 'coding', label: 'Coding' },
  { id: 'study', label: 'Study' },
  { id: 'deep_work', label: 'Deep Work' },
  { id: 'admin', label: 'Admin' },
];

export const QuickAddTask: React.FC<QuickAddTaskProps> = ({
  onCheckTask,
  onTaskAddedDirectly,
  onTriggerTradeoff,
  onDraftChange,
}) => {
  const [title, setTitle] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [category, setCategory] = useState('deep_work');
  const [priority, setPriority] = useState<Priority>('P2');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const notifyDraft = (nextMinutes: number, nextTitle: string) => {
    onDraftChange?.(nextMinutes, nextTitle.trim().length > 0);
  };

  const handleSelectMinutes = (mins: number) => {
    const bounded = Math.min(Math.max(mins, 5), 720);
    setEstimatedMinutes(bounded);
    notifyDraft(bounded, title);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || loading) return;

    setLoading(true);
    setErrorMsg(null);
    const proposed: ProposedTaskPayload = {
      title: title.trim(),
      estimatedMinutes: Math.min(Math.max(estimatedMinutes, 5), 720),
      category,
      priority,
      scheduledDate: getTodayDateString(),
    };

    try {
      const checkResult = await onCheckTask(proposed);

      if (checkResult.willBreach) {
        onTriggerTradeoff(checkResult, proposed);
      } else {
        const res = await fetch('/api/v1/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(proposed),
        });

        if (res.status === 409) {
          const conflictJson = await res.json();
          if (conflictJson?.data?.willBreach) {
            onTriggerTradeoff(conflictJson.data as CheckTaskResult, proposed);
            return;
          }
        }

        if (!res.ok) {
          const errJson = await res.json().catch(() => null);
          setErrorMsg(errJson?.error?.message || 'Could not add task. Please try again.');
          return;
        }

        setTitle('');
        onDraftChange?.(estimatedMinutes, false);
        await onTaskAddedDirectly();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error adding task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-outer)] shadow-[var(--shadow-card)]"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
          <label
            htmlFor="quick-add-input"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]"
          >
            Fast Ingestion (&lt;10s)
          </label>
        </div>
        <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-inset)] border border-[var(--border-subtle)] rounded-[var(--radius-control)]">
          Ctrl + K
        </kbd>
      </div>

      <div className="flex gap-2">
        <input
          id="quick-add-input"
          ref={inputRef}
          type="text"
          value={title}
          maxLength={200}
          onChange={(e) => {
            const val = e.target.value;
            setTitle(val);
            if (errorMsg) setErrorMsg(null);
            notifyDraft(estimatedMinutes, val);
          }}
          placeholder="What do you need to commit to today?..."
          className="flex-1 h-11 bg-[var(--bg-inset)] border border-[var(--border-subtle)] rounded-[var(--radius-inner)] px-4 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors font-medium"
        />

        <button
          type="submit"
          disabled={!title.trim() || loading}
          className="h-11 px-5 rounded-[var(--radius-inner)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--accent-fg)] font-bold text-sm transition-all flex items-center gap-1.5 active:translate-y-px cursor-pointer"
        >
          {loading ? (
            <span
              className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
              aria-label="Checking rim capacity"
            />
          ) : (
            <>
              <span>Add</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs text-[var(--rim-breach)] mt-2">
          {errorMsg}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Estimated duration">
          <Clock className="w-3.5 h-3.5 text-[var(--text-muted)] mr-1" aria-hidden="true" />
          {DURATION_PRESETS.map((p) => (
            <button
              key={p.minutes}
              type="button"
              onClick={() => handleSelectMinutes(p.minutes)}
              className={`min-h-[36px] px-2.5 py-1 rounded-[var(--radius-control)] text-xs font-semibold font-mono tabular-nums transition-colors cursor-pointer ${
                estimatedMinutes === p.minutes
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)]'
                  : 'bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
            >
              {p.label}
            </button>
          ))}

          <label htmlFor="custom-minutes-input" className="sr-only">
            Custom minutes
          </label>
          <input
            id="custom-minutes-input"
            type="number"
            min={5}
            max={720}
            step={5}
            value={estimatedMinutes}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              if (!Number.isNaN(parsed)) {
                setEstimatedMinutes(parsed);
                notifyDraft(parsed, title);
              }
            }}
            aria-label="Custom minutes"
            className="w-16 h-9 bg-[var(--bg-inset)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] px-2 text-xs text-[var(--text-primary)] font-mono tabular-nums text-center focus:outline-none focus:border-[var(--accent)]"
          />
          <span className="text-[11px] text-[var(--text-muted)] font-mono">m</span>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="quick-add-category" className="sr-only">
            Task Category
          </label>
          <select
            id="quick-add-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-9 bg-[var(--bg-inset)] border border-[var(--border-subtle)] rounded-[var(--radius-control)] px-2.5 text-xs text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5" role="group" aria-label="Task Priority">
            {(['P1', 'P2', 'P3'] as Priority[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriority(p)}
                className={`h-9 px-2.5 rounded-[var(--radius-control)] text-xs font-bold transition-colors cursor-pointer ${
                  priority === p
                    ? p === 'P1'
                      ? 'bg-[var(--rim-breach-soft)] text-[var(--rim-breach)] border border-[var(--rim-breach-border)]'
                      : p === 'P2'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                    : 'bg-[var(--bg-inset)] text-[var(--text-muted)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>
    </form>
  );
};
