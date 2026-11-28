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

export const ActiveTaskHero: React.FC<ActiveTaskHeroProps> = ({
  task,
  onCompleteTask,
  onStartTask,
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isRunning && task) {
      timer = setInterval(() => {
        setSecondsElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isRunning, task]);

  // Reset timer on task switch
  useEffect(() => {
    setIsRunning(task?.status === 'IN_PROGRESS');
    setSecondsElapsed(0);
  }, [task?.id, task?.status]);

  if (!task) {
    return (
      <div className="p-6 bg-slate-900/60 border border-slate-800/80 rounded-3xl text-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-800/80 text-slate-400 mx-auto flex items-center justify-center mb-3">
          <Flame className="w-6 h-6 text-slate-500" />
        </div>
        <h3 className="text-base font-bold text-slate-300">No Active Focus Task</h3>
        <p className="text-xs text-slate-500 mt-1">
          Pick a task from today's stack below and hit start to begin a zero-multitasking sprint.
        </p>
      </div>
    );
  }

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const isOvertime = secondsElapsed > task.calibratedMinutes * 60;

  return (
    <div className="relative p-6 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/40 border border-cyan-800/40 rounded-3xl shadow-2xl overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Badges */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500" />
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
            Active Focus Sprint
          </span>
          {task.isMicroSplit && (
            <span className="px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800/60 text-[10px] font-bold flex items-center gap-1">
              <Split className="w-3 h-3" /> Micro-Step
            </span>
          )}
        </div>

        <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
          Target: {formatMinutesToHours(task.calibratedMinutes)}
        </span>
      </div>

      {/* Task Title */}
      <h2 className="text-xl font-extrabold text-white tracking-tight mb-4 leading-snug">
        {task.title}
      </h2>

      {/* Timer & Controls */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-baseline gap-2 font-mono">
          <span
            className={`text-3xl font-black tracking-tight ${
              isOvertime ? 'text-rose-400' : 'text-slate-100'
            }`}
          >
            {formatTimer(secondsElapsed)}
          </span>
          {isOvertime && (
            <span className="text-xs font-bold text-rose-500 animate-pulse uppercase">
              Overtime
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (!isRunning && task.status !== 'IN_PROGRESS') {
                onStartTask(task.id);
              }
              setIsRunning(!isRunning);
            }}
            className={`p-3 rounded-2xl font-bold transition-all ${
              isRunning
                ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/40'
                : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-lg shadow-cyan-500/20'
            }`}
          >
            {isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
          </button>

          <button
            onClick={() => {
              setIsRunning(false);
              onCompleteTask(task, secondsElapsed);
            }}
            className="px-4 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>Mark Complete</span>
          </button>
        </div>
      </div>
    </div>
  );
};
