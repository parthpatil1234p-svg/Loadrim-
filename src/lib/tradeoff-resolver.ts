import { TaskItem, TradeoffOption } from '@/types';
import { getTomorrowDateString } from './utils';

export const MICRO_SPLIT_MINUTES = 25;

export function generateTradeoffOptions(
  proposedTaskTitle: string,
  proposedTaskMinutes: number,
  overflowMinutes: number,
  existingTasks: TaskItem[]
): TradeoffOption[] {
  const options: TradeoffOption[] = [];

  // Option 1: Defer lowest priority pending task (P3 first, then P2)
  const candidateToDefer = [...existingTasks]
    .filter((t) => t.status === 'PENDING' || t.status === 'IN_PROGRESS')
    .sort((a, b) => {
      const priorityWeight: Record<string, number> = { P3: 1, P2: 2, P1: 3 };
      return (priorityWeight[a.priority] || 2) - (priorityWeight[b.priority] || 2);
    })[0];

  if (candidateToDefer) {
    options.push({
      type: 'DEFER',
      label: 'Defer lowest priority task',
      description: `Postpone "${candidateToDefer.title}" (${candidateToDefer.calibratedMinutes}m) to tomorrow to free space.`,
      targetTaskId: candidateToDefer.id,
      freedMinutes: candidateToDefer.calibratedMinutes,
    });
  }

  // Option 2: 25-Minute Micro-Step Split
  if (proposedTaskMinutes > MICRO_SPLIT_MINUTES) {
    const todayMinutes = MICRO_SPLIT_MINUTES;
    const tomorrowMinutes = proposedTaskMinutes - MICRO_SPLIT_MINUTES;
    options.push({
      type: 'MICRO_SPLIT',
      label: 'Commit to 25m kickoff step today',
      description: `Commit to "[Part 1 - 25m] ${proposedTaskTitle}" today; defer the remaining ${tomorrowMinutes}m to tomorrow.`,
      todayMinutes,
      tomorrowMinutes,
    });
  }

  // Option 3: Push Entire Task Deadline
  const tomorrow = getTomorrowDateString();
  options.push({
    type: 'PUSH_DEADLINE',
    label: 'Schedule for tomorrow',
    description: `Move this entire ${proposedTaskMinutes}m task to tomorrow's fresh rim.`,
    newDate: tomorrow,
  });

  return options;
}
