'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Sliders, AlertCircle, X } from 'lucide-react';
import { CapacityState, TaskItem, CheckTaskResult, TradeoffOption } from '@/types';
import { RimMeter } from '@/components/capacity/RimMeter';
import { BurnoutShield } from '@/components/capacity/BurnoutShield';
import { CapacitySettingsDialog } from '@/components/capacity/CapacitySettingsDialog';
import { QuickAddTask } from '@/components/tasks/QuickAddTask';
import { ActiveTaskHero } from '@/components/tasks/ActiveTaskHero';
import { TaskList } from '@/components/tasks/TaskList';
import { TradeoffModal } from '@/components/modals/TradeoffModal';
import { CompletionModal } from '@/components/modals/CompletionModal';
import { getTodayDateString } from '@/lib/utils';

export default function LoadrimDashboard() {
  const [capacity, setCapacity] = useState<CapacityState | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [activeTaskId, setActiveTaskId] = useState<string | undefined>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [quickAddKey, setQuickAddKey] = useState(0);

  // Tradeoff Modal State
  const [tradeoffOpen, setTradeoffOpen] = useState(false);
  const [checkResult, setCheckResult] = useState<CheckTaskResult | null>(null);
  const [proposedTask, setProposedTask] = useState<{
    title: string;
    estimatedMinutes: number;
    category: string;
    priority: 'P1' | 'P2' | 'P3';
    scheduledDate: string;
  } | null>(null);

  // Completion Modal State
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [taskToComplete, setTaskToComplete] = useState<TaskItem | null>(null);

  const syncActiveTaskSelection = useCallback((items: TaskItem[], currentId?: string) => {
    const stillActive = items.find(
      (t) => t.id === currentId && (t.status === 'PENDING' || t.status === 'IN_PROGRESS')
    );
    if (stillActive) return currentId;

    const nextActive =
      items.find((t) => t.status === 'IN_PROGRESS') ||
      items.find((t) => t.status === 'PENDING');
    return nextActive?.id;
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const today = getTodayDateString();
      const [capRes, tasksRes] = await Promise.all([
        fetch(`/api/v1/capacity?date=${today}`),
        fetch(`/api/v1/tasks?date=${today}`),
      ]);

      if (!capRes.ok || !tasksRes.ok) {
        setErrorBanner('Failed to sync daily capacity with server.');
        return;
      }

      const capData = await capRes.json();
      const tasksData = await tasksRes.json();
      setCapacity(capData.data);
      setTasks(tasksData.data);
      setActiveTaskId((prev) => syncActiveTaskSelection(tasksData.data, prev));
    } catch {
      setErrorBanner('Network error while connecting to Loadrim.');
    } finally {
      setLoading(false);
    }
  }, [syncActiveTaskSelection]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitial() {
      try {
        const today = getTodayDateString();
        const [capRes, tasksRes] = await Promise.all([
          fetch(`/api/v1/capacity?date=${today}`),
          fetch(`/api/v1/tasks?date=${today}`),
        ]);

        if (cancelled) return;

        if (capRes.ok && tasksRes.ok) {
          const capData = await capRes.json();
          const tasksData = await tasksRes.json();
          if (cancelled) return;
          setCapacity(capData.data);
          setTasks(tasksData.data);
          setActiveTaskId((prev) => syncActiveTaskSelection(tasksData.data, prev));
        } else {
          setErrorBanner('Failed to load initial capacity state.');
        }
      } catch {
        if (!cancelled) {
          setErrorBanner('Unable to reach Loadrim API.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [syncActiveTaskSelection]);

  const handleCheckTask = async (taskInput: {
    title: string;
    estimatedMinutes: number;
    category: string;
    priority: 'P1' | 'P2' | 'P3';
    scheduledDate: string;
  }): Promise<CheckTaskResult> => {
    const res = await fetch('/api/v1/tasks/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskInput),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message || 'Failed to check task capacity');
    }
    return json.data;
  };

  const handleTriggerTradeoff = (
    result: CheckTaskResult,
    taskInput: {
      title: string;
      estimatedMinutes: number;
      category: string;
      priority: 'P1' | 'P2' | 'P3';
      scheduledDate: string;
    }
  ) => {
    setCheckResult(result);
    setProposedTask(taskInput);
    setTradeoffOpen(true);
  };

  const handleResolveTradeoff = async (
    action: 'DEFER' | 'MICRO_SPLIT' | 'PUSH_DEADLINE',
    option: TradeoffOption
  ) => {
    if (!proposedTask) return;

    const payload = {
      action,
      originalTask: proposedTask,
      targetTaskId: option.targetTaskId,
      todayMinutes: option.todayMinutes,
      deferredDate: option.newDate,
    };

    const res = await fetch('/api/v1/tradeoff/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      setErrorBanner(errJson?.error?.message || 'Failed to execute trade-off resolution.');
      return;
    }

    setTradeoffOpen(false);
    setCheckResult(null);
    setProposedTask(null);
    setQuickAddKey((prev) => prev + 1);
    await refreshData();
  };

  const handleStartTask = async (taskId: string) => {
    setActiveTaskId(taskId);
    const res = await fetch(`/api/v1/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'IN_PROGRESS' }),
    });
    if (!res.ok) {
      setErrorBanner('Could not start selected task.');
    }
    await refreshData();
  };

  const handleOpenCompleteModal = (task: TaskItem) => {
    setTaskToComplete(task);
    setCompleteModalOpen(true);
  };

  const handleConfirmComplete = async (actualMinutes: number) => {
    if (!taskToComplete) return;

    const res = await fetch(`/api/v1/tasks/${taskToComplete.id}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actualMinutes }),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      setErrorBanner(errJson?.error?.message || 'Failed to mark task complete.');
      return;
    }

    setTaskToComplete(null);
    setCompleteModalOpen(false);
    setActiveTaskId(undefined);
    await refreshData();
  };

  const handleDeleteTask = async (taskId: string) => {
    const res = await fetch(`/api/v1/tasks/${taskId}`, { method: 'DELETE' });
    if (!res.ok) {
      setErrorBanner('Failed to remove task.');
      return;
    }
    if (activeTaskId === taskId) {
      setActiveTaskId(undefined);
    }
    await refreshData();
  };

  const handleSaveSettings = async (hours: number, factor: number) => {
    const res = await fetch('/api/v1/capacity/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ availableHours: hours, focusFactor: factor }),
    });
    if (!res.ok) {
      setErrorBanner('Failed to save rim settings.');
      return;
    }
    await refreshData();
  };

  const handleResetGuard = async () => {
    const res = await fetch('/api/v1/capacity/reset-guard', { method: 'POST' });
    if (!res.ok) {
      setErrorBanner('Failed to reset burnout guard.');
      return;
    }
    await refreshData();
  };

  const activeTask =
    tasks.find(
      (t) => t.id === activeTaskId && (t.status === 'PENDING' || t.status === 'IN_PROGRESS')
    ) || null;

  if (loading && !capacity) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-mono">Calibrating Loadrim...</span>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-[100dvh] bg-[#070b14] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800/80 bg-slate-950/60 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-cyan-500 flex items-center justify-center font-black text-slate-950 text-base shadow-lg shadow-cyan-500/25">
              LR
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-base tracking-tight text-white">Loadrim</h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800/60 uppercase tracking-wider">
                  Burnout Guardrail
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Daily Load ki Aakhri Seema (Hard Capacity Gate)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open Rim Settings"
              className="min-h-[44px] px-3 py-2 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors flex items-center gap-2 text-xs font-semibold cursor-pointer"
            >
              <Sliders className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              <span className="hidden sm:inline">Rim Settings</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-8 flex-1 w-full">
        {errorBanner && (
          <div
            role="alert"
            className="mb-6 p-3.5 rounded-2xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" aria-hidden="true" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Dismiss error"
              className="p-1 rounded-lg hover:bg-rose-900/60 text-rose-300 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {capacity && (
          <div className="mb-6">
            <BurnoutShield capacity={capacity} onResetGuard={handleResetGuard} />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            {capacity && (
              <RimMeter capacity={capacity} onOpenSettings={() => setSettingsOpen(true)} />
            )}

            <ActiveTaskHero
              task={activeTask}
              onCompleteTask={(task) => handleOpenCompleteModal(task)}
              onStartTask={handleStartTask}
            />
          </div>

          <div className="lg:col-span-7 space-y-6">
            <QuickAddTask
              key={quickAddKey}
              onCheckTask={handleCheckTask}
              onTaskAddedDirectly={refreshData}
              onTriggerTradeoff={handleTriggerTradeoff}
            />

            <TaskList
              tasks={tasks}
              activeTaskId={activeTaskId}
              onStartTask={handleStartTask}
              onOpenCompleteModal={handleOpenCompleteModal}
              onDeleteTask={handleDeleteTask}
            />
          </div>
        </div>
      </div>

      <TradeoffModal
        isOpen={tradeoffOpen}
        onClose={() => setTradeoffOpen(false)}
        checkResult={checkResult}
        proposedTask={proposedTask}
        onResolve={handleResolveTradeoff}
      />

      <CompletionModal
        isOpen={completeModalOpen}
        task={taskToComplete}
        onClose={() => {
          setCompleteModalOpen(false);
          setTaskToComplete(null);
        }}
        onConfirmComplete={handleConfirmComplete}
      />

      {capacity && (
        <CapacitySettingsDialog
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          initialHours={capacity.availableHours}
          initialFactor={capacity.focusFactor}
          onSave={handleSaveSettings}
        />
      )}
    </main>
  );
}
