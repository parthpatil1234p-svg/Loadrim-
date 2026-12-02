'use client';

import React, { useState, useEffect } from 'react';
import { X, Sliders, Check } from 'lucide-react';
import { formatMinutesToHours } from '@/lib/utils';

interface CapacitySettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialHours: number;
  initialFactor: number;
  onSave: (hours: number, factor: number) => Promise<void>;
}

interface CapacitySettingsFormProps {
  onClose: () => void;
  initialHours: number;
  initialFactor: number;
  onSave: (hours: number, factor: number) => Promise<void>;
}

const CapacitySettingsForm: React.FC<CapacitySettingsFormProps> = ({
  onClose,
  initialHours,
  initialFactor,
  onSave,
}) => {
  const [hours, setHours] = useState(initialHours);
  const [factor, setFactor] = useState(initialFactor);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const previewMinutes = Math.round(hours * factor * 60);

  const handleSave = async () => {
    if (saving) return;
    try {
      setSaving(true);
      await onSave(hours, factor);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
    >
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close rim settings"
          className="absolute top-4 right-4 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-2xl bg-cyan-950/60 text-cyan-400 border border-cyan-800/40">
            <Sliders className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 id="settings-modal-title" className="text-lg font-bold text-white">
              Daily Rim Configuration
            </h3>
            <p className="text-xs text-slate-400">Set realistic boundaries for your daily work capacity.</p>
          </div>
        </div>

        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <label htmlFor="available-hours-slider" className="text-sm font-semibold text-slate-300">
              Available Daily Hours
            </label>
            <span className="text-sm font-bold text-cyan-400 font-mono">{hours}h</span>
          </div>
          <input
            id="available-hours-slider"
            type="range"
            min="1"
            max="12"
            step="0.5"
            value={hours}
            onChange={(e) => setHours(parseFloat(e.target.value))}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            Real uninterrupted hours free outside classes/chores.
          </p>
        </div>

        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <label htmlFor="focus-factor-slider" className="text-sm font-semibold text-slate-300">
              Realistic Focus Factor
            </label>
            <span className="text-sm font-bold text-cyan-400 font-mono">{(factor * 100).toFixed(0)}%</span>
          </div>
          <input
            id="focus-factor-slider"
            type="range"
            min="0.4"
            max="0.9"
            step="0.05"
            value={factor}
            onChange={(e) => setFactor(parseFloat(e.target.value))}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            Accounts for context-switching and rest (0.65-0.75 recommended).
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800/80 mb-6 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Effective Daily Rim
            </span>
            <div className="text-xs text-slate-400">Available × Focus Factor</div>
          </div>
          <span className="text-2xl font-black text-emerald-400 font-mono">
            {formatMinutesToHours(previewMinutes)}
          </span>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] py-3 px-4 rounded-xl border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors text-sm font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex-1 min-h-[44px] py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 transition-colors text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 cursor-pointer"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Apply Rim'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const CapacitySettingsDialog: React.FC<CapacitySettingsDialogProps> = ({
  isOpen,
  onClose,
  initialHours,
  initialFactor,
  onSave,
}) => {
  if (!isOpen) return null;

  return (
    <CapacitySettingsForm
      key={`${initialHours}-${initialFactor}`}
      onClose={onClose}
      initialHours={initialHours}
      initialFactor={initialFactor}
      onSave={onSave}
    />
  );
};
