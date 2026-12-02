export type Priority = 'P1' | 'P2' | 'P3';

export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'DEFERRED';

export interface TaskItem {
  id: string;
  title: string;
  estimatedMinutes: number;
  calibratedMinutes: number;
  actualMinutes: number | null;
  priority: Priority;
  category: string;
  scheduledDate: string;
  status: TaskStatus;
  isMicroSplit: boolean;
  parentTaskId?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryCalibrationInfo {
  category: string;
  multiplier: number;
  sampleCount: number;
}

export interface CapacityState {
  date: string;
  availableHours: number;
  focusFactor: number;
  baseCapacityMinutes: number;
  effectiveCapacityMinutes: number;
  committedMinutes: number;
  remainingMinutes: number;
  rimPercentage: number;
  status: 'SAFE' | 'CAUTION' | 'BREACHED';
  burnoutGuard: {
    isThrottled: boolean;
    consecutiveOverruns: number;
    consecutiveLateNights: number;
    warning: string | null;
  };
  calibrations?: CategoryCalibrationInfo[];
}

export type TradeoffType = 'DEFER' | 'MICRO_SPLIT' | 'PUSH_DEADLINE';

export interface TradeoffOption {
  type: TradeoffType;
  label: string;
  description: string;
  targetTaskId?: string;
  freedMinutes?: number;
  todayMinutes?: number;
  tomorrowMinutes?: number;
  newDate?: string;
}

export interface CheckTaskResult {
  willBreach: boolean;
  calibratedMinutes: number;
  newCommittedMinutes: number;
  effectiveCapacityMinutes: number;
  safeRemainingMinutes: number;
  overflowMinutes?: number;
  tradeoffOptions?: TradeoffOption[];
}
