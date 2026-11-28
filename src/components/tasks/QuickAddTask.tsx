'use client';

import React, { useState } from 'react';
import { Plus, Clock, Tag, ArrowRight, Sparkles } from 'lucide-react';
import { Priority, CheckTaskResult } from '@/types';
import { getTodayDateString } from '@/lib/utils';

interface QuickAddTaskProps {
  onCheckTask: (task: {
    title: string;
    estimatedMinutes: number;
    category: string;
    priority: Priority;
    scheduledDate: string;
  }) => Promise<CheckTaskResult>;
  onTaskAddedDirectly: () => Promise<void>;
  onTriggerTradeoff: (result: CheckTaskResult, proposedTask: {
    title: string;
    estimatedMinutes: number;
    category: string;
    priority: Priority;
    scheduledDate: string;
  }) => void;
}

const DURATION_PRESETS = [
  { label: '15m', minutes: 15 },
  { label: '25m', minutes: 25 },
  { label: '45m', minutes: 45 },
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
}) => {
  const [title, setTitle] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [category, setCategory] = useState('deep_work');
  const [priority, setPriority] = useState<Priority>('P2');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || loading) return;

    setLoading(true);
    const proposed = {
      title: title.trim(),
      estimatedMinutes,
      category,
      priority,
      scheduledDate: getTodayDateString(),
    };

    try {
      const checkResult = await onCheckTask(proposed);

      if (checkResult.willBreach) {
        onTriggerTradeoff(checkResult, proposed);
      } else {
        // Safe to add directly
        const res = await fetch('/api/v1/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(proposed),
        });

        if (res.ok) {
          setTitle('');
          await onTaskAddedDirectly();
        }
      }
    } catch (err) {
      console.error('Error submitting task:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-5 bg-slate-900/80 border border-slate-800 rounded-3xl backdrop-blur-xl shadow-xl"
    >
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-4 h-4 text-cyan-400" />
        <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Fast Ingestion (&lt;10s)
        </span>
      </div>

      {/* Main Input Row */}
      <div className="flex gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What do you need to commit to today?..."
          className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all font-medium"
        />

        <button
          type="submit"
          disabled={!title.trim() || loading}
          className="px-5 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-sm transition-all flex items-center gap-1.5 shadow-lg shadow-cyan-500/20 active:scale-95"
        >
          {loading ? (
            <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <span>Add</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>

      {/* Quick Option Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-800/60">
        {/* Duration Pills */}
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-500 mr-1" />
          {DURATION_PRESETS.map((p) => (
            <button
              key={p.minutes}
              type="button"
              onClick={() => setEstimatedMinutes(p.minutes)}
              className={`px-2.5 py-1 rounded-xl text-xs font-semibold transition-all ${
                estimatedMinutes === p.minutes
                  ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-700/60'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Priority & Category */}
        <div className="flex items-center gap-2">
          {/* Category Dropdown */}
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1 text-xs text-slate-300 focus:outline-none focus:border-cyan-500 cursor-pointer"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          {/* Priority Toggles */}
          {(['P1', 'P2', 'P3'] as Priority[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriority(p)}
              className={`px-2 py-1 rounded-xl text-xs font-bold transition-all ${
                priority === p
                  ? p === 'P1'
                    ? 'bg-rose-950 text-rose-300 border border-rose-800'
                    : p === 'P2'
                    ? 'bg-amber-950 text-amber-300 border border-amber-800'
                    : 'bg-slate-800 text-slate-300 border border-slate-700'
                  : 'bg-slate-950 text-slate-500 border border-slate-800/80 hover:text-slate-400'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
};
