'use client';

import React from 'react';
import { Check, Play, Trash2, Clock, Split } from 'lucide-react';
import { TaskItem } from '@/types';
import { formatMinutesToHours } from '@/lib/utils';

interface TaskListProps {
  tasks: TaskItem[];
  activeTaskId?: string;
  onStartTask: (taskId: string) => void;
  onOpenCompleteModal: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
}

export const TaskList: React.FC<TaskListProps> = ({
  tasks,
  activeTaskId,
  onStartTask,
  onOpenCompleteModal,
  onDeleteTask,
}) => {
  const pendingTasks = tasks.filter((t) => t.status !== 'COMPLETED');
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED');

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label="Today's Committed Stack"
        className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-outer)] shadow-[var(--shadow-card)]"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Today&apos;s Committed Stack
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-[var(--radius-control)] bg-[var(--bg-inset)] border border-[var(--border-subtle)] text-[var(--accent)] font-mono tabular-nums">
              {pendingTasks.length}
            </span>
          </div>
          <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
            {formatMinutesToHours(pendingTasks.reduce((sum, t) => sum + t.calibratedMinutes, 0))} total
          </span>
        </div>

        {pendingTasks.length === 0 ? (
          <div className="py-8 px-4 rounded-[var(--radius-inner)] bg-[var(--bg-inset)] border border-dashed border-[var(--border-subtle)] text-center text-[var(--text-muted)] text-xs">
            Your committed stack is clear. Queue your next micro-commitment above within your safe rim.
          </div>
        ) : (
          <div className="space-y-2">
            {pendingTasks.map((task) => {
              const isActive = task.id === activeTaskId;
              return (
                <div
                  key={task.id}
                  className={`p-3.5 rounded-[var(--radius-inner)] border transition-colors flex items-center justify-between gap-3 ${
                    isActive
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                      : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenCompleteModal(task)}
                      aria-label={`Mark "${task.title}" as complete`}
                      className="min-w-[44px] min-h-[44px] -m-2.5 flex items-center justify-center group cursor-pointer flex-shrink-0"
                    >
                      <span className="w-5 h-5 rounded-md border border-[var(--border-strong)] group-hover:border-[var(--rim-safe)] group-hover:bg-[var(--bg-surface)] flex items-center justify-center transition-colors">
                        <Check
                          className="w-3.5 h-3.5 text-transparent group-hover:text-[var(--rim-safe)]"
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {task.title}
                        </span>
                        {task.isMicroSplit && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)] text-[10px] font-bold flex items-center gap-0.5 flex-shrink-0">
                            <Split className="w-2.5 h-2.5" aria-hidden="true" /> 25m
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-[var(--text-muted)]">
                        <span className="flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {formatMinutesToHours(task.calibratedMinutes)}
                          {task.calibratedMinutes !== task.estimatedMinutes && (
                            <span className="text-[10px] text-[var(--text-muted)]">
                              (calibrated from {task.estimatedMinutes}m)
                            </span>
                          )}
                        </span>
                        <span aria-hidden="true">•</span>
                        <span className="capitalize">{task.category.replace('_', ' ')}</span>
                        <span aria-hidden="true">•</span>
                        <span
                          className={`font-bold ${
                            task.priority === 'P1'
                              ? 'text-[var(--rim-breach)]'
                              : task.priority === 'P2'
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {task.priority}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => onStartTask(task.id)}
                        aria-label={`Focus on "${task.title}"`}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[var(--radius-control)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] hover:border-[var(--accent)] text-[var(--text-secondary)] transition-colors cursor-pointer"
                        title="Focus on this task"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Remove "${task.title}"`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[var(--radius-control)] text-[var(--text-muted)] hover:text-[var(--rim-breach)] hover:bg-[var(--rim-breach-soft)] transition-colors cursor-pointer"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {completedTasks.length > 0 && (
        <section
          aria-label="Completed Today"
          className="p-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[var(--radius-outer)]"
        >
          <div className="flex items-center justify-between mb-3 text-xs text-[var(--text-muted)] font-semibold uppercase tracking-wider">
            <span>Completed Today ({completedTasks.length})</span>
            <span className="font-mono tabular-nums">
              {formatMinutesToHours(
                completedTasks.reduce((sum, t) => sum + (t.actualMinutes || t.calibratedMinutes), 0)
              )}{' '}
              logged
            </span>
          </div>
          <div className="space-y-1.5">
            {completedTasks.map((task) => (
              <div
                key={task.id}
                className="px-3 py-2 rounded-[var(--radius-control)] bg-[var(--bg-inset)] border border-[var(--border-subtle)] flex items-center justify-between text-xs gap-2"
              >
                <span className="line-through text-[var(--text-muted)] truncate">{task.title}</span>
                <span className="text-[var(--text-secondary)] font-mono tabular-nums flex-shrink-0">
                  {task.actualMinutes ? `${task.actualMinutes}m actual` : `${task.calibratedMinutes}m`}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
