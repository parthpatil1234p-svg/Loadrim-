'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Zap,
  Sliders,
  Calendar,
  Layers,
  Sparkles,
  Flame,
  Activity,
} from 'lucide-react';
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

  // Fetch Capacity & Tasks
  const fetchData = useCallback(async () => {
    try {
      const today = getTodayDateString();
      const [capRes, tasksRes] = await Promise.all([
        fetch(`/api/v1/capacity?date=${today}`),
        fetch(`/api/v1/tasks?date=${today}`),
      ]);

      if (capRes.ok && tasksRes.ok) {
        const capData = await capRes.json();
        const tasksData = await tasksRes.json();
        setCapacity(capData.data);
        setTasks(tasksData.data);

        // Auto-select first in-progress or pending task if none is active
        const items: TaskItem[] = tasksData.data;
        const currentActive =
          items.find((t) => t.status === 'IN_PROGRESS') ||
          items.find((t) => t.status === 'PENDING');
        if (currentActive && !activeTaskId) {
          setActiveTaskId(currentActive.id);
        }
      }
    } catch (err) {
      console.error('Failed to load Loadrim dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, [activeTaskId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Pre-flight Task Check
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
    return json.data;
  };

  // Trade-off Trigger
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

  // Resolve Tradeoff Action
  const handleResolveTradeoff = async (
    action: 'DEFER' | 'MICRO_SPLIT' | 'PUSH_DEADLINE',
    option: TradeoffOption
  ) => {
    if (!proposedTask) return;

    try {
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

      if (res.ok) {
        setTradeoffOpen(false);
        setCheckResult(null);
        setProposedTask(null);
        await fetchData();
      }
    } catch (err) {
      console.error('Failed to resolve tradeoff:', err);
    }
  };

  // Start Focus Task
  const handleStartTask = async (taskId: string) => {
    setActiveTaskId(taskId);
    await fetch(`/api/v1/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'IN_PROGRESS' }),
    });
    await fetchData();
  };

  // Open Complete Modal
  const handleOpenCompleteModal = (task: TaskItem) => {
    setTaskToComplete(task);
    setCompleteModalOpen(true);
  };

  // Confirm Complete with Actual Minutes
  const handleConfirmComplete = async (actualMinutes: number) => {
    if (!taskToComplete) return;

    await fetch(`/api/v1/tasks/${taskToComplete.id}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actualMinutes }),
    });

    setTaskToComplete(null);
    setCompleteModalOpen(false);
    await fetchData();
  };

  // Delete Task
  const handleDeleteTask = async (taskId: string) => {
    await fetch(`/api/v1/tasks/${taskId}`, { method: 'DELETE' });
    if (activeTaskId === taskId) {
      setActiveTaskId(undefined);
    }
    await fetchData();
  };

  // Save Settings
  const handleSaveSettings = async (hours: number, factor: number) => {
    await fetch('/api/v1/capacity/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ availableHours: hours, focusFactor: factor }),
    });
    await fetchData();
  };

  const activeTask = tasks.find((t) => t.id === activeTaskId) || null;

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
    <main className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="border-b border-slate-800/80 bg-slate-950/60 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-cyan-500 flex items-center justify-center font-black text-slate-950 text-base shadow-lg shadow-cyan-500/25">
              LR
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight text-white">Loadrim</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800/60 uppercase tracking-wider">
                  Burnout Guardrail
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Daily Load ki Aakhri Seema (Hard Capacity Gate)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setSettingsOpen(true)}
              className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors flex items-center gap-2 text-xs font-semibold"
            >
              <Sliders className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline">Rim Settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-4 py-8 flex-1 w-full">
        {/* Burnout Recovery Alert Banner */}
        {capacity && (
          <div className="mb-6">
            <BurnoutShield capacity={capacity} />
          </div>
        )}

        {/* 2-Column Responsive Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Rim Gauge & Focus Hero (5 Cols) */}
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

          {/* Right Column: Ingestion & Daily Stack (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <QuickAddTask
              onCheckTask={handleCheckTask}
              onTaskAddedDirectly={fetchData}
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

      {/* Forced Trade-Off Modal */}
      <TradeoffModal
        isOpen={tradeoffOpen}
        onClose={() => setTradeoffOpen(false)}
        checkResult={checkResult}
        proposedTask={proposedTask}
        onResolve={handleResolveTradeoff}
      />

      {/* Actual Duration Completion Modal */}
      <CompletionModal
        isOpen={completeModalOpen}
        task={taskToComplete}
        onClose={() => {
          setCompleteModalOpen(false);
          setTaskToComplete(null);
        }}
        onConfirmComplete={handleConfirmComplete}
      />

      {/* Capacity Settings Dialog */}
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
