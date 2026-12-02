'use client';

import React, { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

export type ThemeMode = 'dark' | 'light';

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeMode>('dark');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('loadrim-theme');
      if (saved === 'light' || saved === 'dark') {
        document.documentElement.setAttribute('data-theme', saved);
        queueMicrotask(() => setTheme(saved));
      }
    } catch {
      // Ignore storage access failures in restricted environments
    }
  }, []);

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('loadrim-theme', next);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      className="min-w-[44px] min-h-[44px] px-3 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
    >
      {theme === 'dark' ? (
        <Sun className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
      )}
      <span className="hidden md:inline capitalize">{theme === 'dark' ? 'Light' : 'Dark'}</span>
    </button>
  );
}
