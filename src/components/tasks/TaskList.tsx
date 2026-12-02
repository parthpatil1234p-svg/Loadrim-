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
        className="p-5 bg-slate-900/80 border border-slate-800 rounded-3xl backdrop-blur-xl shadow-xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Today&apos;s Committed Stack
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-800 text-cyan-400 font-mono">
              {pendingTasks.length}
            </span>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {formatMinutesToHours(pendingTasks.reduce((sum, t) => sum + t.calibratedMinutes, 0))} total
          </span>
        </div>

        {pendingTasks.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            No pending tasks. Use Fast Ingestion above to schedule within your safe rim.
          </div>
        ) : (
          <div className="space-y-2">
            {pendingTasks.map((task) => {
              const isActive = task.id === activeTaskId;
              return (
                <div
                  key={task.id}
                  className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                    isActive
                      ? 'bg-cyan-950/40 border-cyan-700/60 shadow-md shadow-cyan-950/30'
                      : 'bg-slate-950/80 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenCompleteModal(task)}
                      aria-label={`Mark "${task.title}" as complete`}
                      className="min-w-[44px] min-h-[44px] -m-2.5 flex items-center justify-center group cursor-pointer flex-shrink-0"
                    >
                      <span className="w-5 h-5 rounded-lg border border-slate-700 group-hover:border-emerald-500 group-hover:bg-emerald-500/10 flex items-center justify-center transition-colors">
                        <Check
                          className="w-3.5 h-3.5 text-transparent group-hover:text-emerald-400"
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-200 truncate">
                          {task.title}
                        </span>
                        {task.isMicroSplit && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 text-[10px] font-bold flex items-center gap-0.5 flex-shrink-0">
                            <Split className="w-2.5 h-2.5" aria-hidden="true" /> 25m
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-slate-400">
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {formatMinutesToHours(task.calibratedMinutes)}
                          {task.calibratedMinutes !== task.estimatedMinutes && (
                            <span className="text-[10px] text-slate-400">
                              (calibrated from {task.estimatedMinutes}m)
                            </span>
                          )}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">•</span>
                        <span className="capitalize text-slate-400">{task.category.replace('_', ' ')}</span>
                        <span className="text-slate-600" aria-hidden="true">•</span>
                        <span
                          className={`font-bold ${
                            task.priority === 'P1'
                              ? 'text-rose-400'
                              : task.priority === 'P2'
                              ? 'text-amber-400'
                              : 'text-slate-400'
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
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-slate-300 transition-colors cursor-pointer"
                        title="Focus on this task"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Remove "${task.title}"`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors cursor-pointer"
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
          className="p-4 bg-slate-900/40 border border-slate-800/50 rounded-3xl"
        >
          <div className="flex items-center justify-between mb-3 text-xs text-slate-400 font-semibold uppercase tracking-wider">
            <span>Completed Today ({completedTasks.length})</span>
            <span>
              {formatMinutesToHours(
                completedTasks.reduce((sum, t) => sum + (t.actualMinutes || t.calibratedMinutes), 0)
              )}{' '}
              logged
            </span>
          </div>
          <div className="space-y-1.5 opacity-70">
            {completedTasks.map((task) => (
              <div
                key={task.id}
                className="px-3 py-2 rounded-xl bg-slate-950/40 border border-slate-800/40 flex items-center justify-between text-xs gap-2"
              >
                <span className="line-through text-slate-400 truncate">{task.title}</span>
                <span className="text-slate-400 font-mono flex-shrink-0">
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
