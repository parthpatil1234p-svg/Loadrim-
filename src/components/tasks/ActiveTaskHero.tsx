'use client';

import React, { useState, useEffect } from 'react';
import { Play, Pause, CheckCircle2, Flame, Split } from 'lucide-react';
import { TaskItem } from '@/types';
import { formatMinutesToHours } from '@/lib/utils';

interface ActiveTaskHeroProps {
  task: TaskItem | null;
  onCompleteTask: (task: TaskItem, elapsedSeconds: number) => void;
  onStartTask: (taskId: string) => void;
}

interface ActiveSprintCardProps {
  task: TaskItem;
  onCompleteTask: (task: TaskItem, elapsedSeconds: number) => void;
  onStartTask: (taskId: string) => void;
}

const ActiveSprintCard: React.FC<ActiveSprintCardProps> = ({
  task,
  onCompleteTask,
  onStartTask,
}) => {
  const [isRunning, setIsRunning] = useState(task.status === 'IN_PROGRESS');
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const targetSeconds = Math.max(task.calibratedMinutes * 60, 1);
  const progressPct = Math.min((secondsElapsed / targetSeconds) * 100, 100);
  const isOvertime = secondsElapsed > targetSeconds;

  return (
    <section
      aria-label="Active Focus Sprint"
      className="relative p-6 bg-[var(--bg-surface)] border border-[var(--accent-border)] rounded-[var(--radius-outer)] shadow-[var(--shadow-card)] overflow-hidden"
    >
      <div className="flex items-center justify-between mb-3 gap-2">
        <div className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: isRunning ? 'var(--accent)' : 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
            Active Focus Sprint
          </span>
          {task.isMicroSplit && (
            <span className="px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] text-[10px] font-bold flex items-center gap-1">
              <Split className="w-3 h-3" aria-hidden="true" /> Micro-Step
            </span>
          )}
        </div>

        <span className="text-xs px-2.5 py-0.5 rounded-[var(--radius-control)] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-mono tabular-nums">
          Target: {formatMinutesToHours(task.calibratedMinutes)}
        </span>
      </div>

      <h2 className="text-xl font-extrabold text-[var(--text-primary)] tracking-tight mb-4 leading-snug">
        {task.title}
      </h2>

      {/* Sprint Progress Track */}
      <div className="h-1.5 w-full rounded-full bg-[var(--bg-inset)] border border-[var(--border-subtle)] overflow-hidden mb-4">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${progressPct}%`,
            backgroundColor: isOvertime ? 'var(--rim-breach)' : 'var(--accent)',
          }}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2 font-mono tabular-nums">
          <span
            className={`text-3xl font-black tracking-tight ${
              isOvertime ? 'text-[var(--rim-breach)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {formatTimer(secondsElapsed)}
          </span>
          {isOvertime && (
            <span className="text-xs font-bold text-[var(--rim-breach)] uppercase">Overtime</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={isRunning ? 'Pause sprint timer' : 'Start sprint timer'}
            onClick={() => {
              if (!isRunning && task.status !== 'IN_PROGRESS') {
                onStartTask(task.id);
              }
              setIsRunning(!isRunning);
            }}
            className={`min-w-[44px] min-h-[44px] p-3 rounded-[var(--radius-inner)] font-bold transition-colors cursor-pointer flex items-center justify-center ${
              isRunning
                ? 'bg-[var(--bg-inset)] text-[var(--rim-caution)] border border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
            }`}
          >
            {isRunning ? (
              <Pause className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              onCompleteTask(task, secondsElapsed);
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-[var(--radius-inner)] bg-[var(--rim-safe)] hover:opacity-90 text-white font-bold text-sm transition-all flex items-center gap-2 active:translate-y-px cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            <span>Mark Complete</span>
          </button>
        </div>
      </div>
    </section>
  );
};

export const ActiveTaskHero: React.FC<ActiveTaskHeroProps> = ({
  task,
  onCompleteTask,
  onStartTask,
}) => {
  if (!task) {
    return (
      <section
        aria-label="Active Focus Sprint"
        className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-outer)] text-center shadow-[var(--shadow-card)]"
      >
        <div className="w-11 h-11 rounded-[var(--radius-inner)] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--text-muted)] mx-auto flex items-center justify-center mb-3">
          <Flame className="w-5 h-5" aria-hidden="true" />
        </div>
        <h3 className="text-base font-bold text-[var(--text-primary)]">No Active Focus Task</h3>
        <p className="text-xs text-[var(--text-muted)] mt-1 max-w-xs mx-auto">
          Add a task or click focus on an item from your stack to start a single-threaded sprint.
        </p>
      </section>
    );
  }

  return (
    <ActiveSprintCard
      key={task.id}
      task={task}
      onCompleteTask={onCompleteTask}
      onStartTask={onStartTask}
    />
  );
};
