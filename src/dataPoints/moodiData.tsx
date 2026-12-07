// Identifies whether the person creating an account or viewing the app is a parent or a child.
export type FamilyRole = 'parent' | 'child';

// Tracks task progress
export type TaskProgress = 'planning' | 'planned' | 'crunch-time' | 'completed' | 'pending-review';

// Measures Effort 1 = small, 2 = medium, 3 = large, 4 = overwhelming
export type TaskEffort = 1 | 2 | 3 | 4;

// Measures Due dates in a flexible/stress reduced way
export type TimingFeel = 'flexible' | 'on-time' | 'getting-tight!' | 'oops!';

// Main Task Interface defining the structure of a task object
export interface Task {
  id: string;                    // Each task gets it's own ID string
  title: string;                // Title of task
  description?: string;        // Optional description of task. Title may also serve as description.
  assignedTo: string;          // Who the task is assigned to (user ID)
  createdBy: FamilyRole;       // Who created the task defined by FamilyRole type
  targetDate: string;            // Target date for task completion
  targetTime?: string;         // Optional target time for task completion
  timingFeel: TimingFeel;      // How the target date feels defined by TimingFeel type
  effort: TaskEffort;         // Effort required for task completion defined by TaskEffort type
  estimatedMinutes?: number;     // Optional estimated time in minutes to complete the task which will feed into the timingFeel and effort calculations
  treatReward: number;        //Exact number of treats earned when completed
  requiresReview: boolean;        // Does task require review by parent before treat is given
  progress: TaskProgress;      // Current progress of task defined by TaskProgress type
}

// Data passed to the pet screen so Mochi reacts when treats are earned or fed and count is kept
export interface PetRewardSync {
  treatsBalance: number;       // Total treats currently available to feed Mochi
  happinessLevel: number;      // 0 - 100 score controlling Mochi's mood & animations
  streakDays: number;          // Consecutive days with completed tasks
  isStreakActive: boolean;     // Controls whether Mochi stays vibrant or looks sleepy or has muted colors, whatever we end up going with
}

// Calculates the timing feel based on the target date, target time, effort, and estimated minutes
export function calculateTimingFeel(
  targetDate: string,
  targetTime: string | undefined,
  effort: TaskEffort,
  estimatedMinutes?: number,
  now: Date = new Date()
): TimingFeel {
  const [year, month, day] = targetDate.split('-').map(Number);
  if (!year || !month || !day) return 'flexible';

  // Default to end of day (23:59) if no specific clock time is set
  let hours = 23;
  let minutes = 59;

  if (targetTime && targetTime.trim()) {
    const match = targetTime.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (match) {
      hours = Number(match[1]);
      minutes = Number(match[2]);
      const meridiem = match[3]?.toUpperCase();
      if (meridiem === 'PM' && hours < 12) hours += 12;
      if (meridiem === 'AM' && hours === 12) hours = 0;
    }
  }

  const deadline = new Date(year, month - 1, day, hours, minutes, 0, 0);
  const minutesLeft = (deadline.getTime() - now.getTime()) / 60000;

  if (minutesLeft < 0) return 'oops!';

  // Fallback duration scales with difficulty if user leaves duration blank
  const baseMinutes = estimatedMinutes && estimatedMinutes > 0 ? estimatedMinutes : effort * 15;
  const difficultyMultiplier: Record<TaskEffort, number> = {
  // Multiplies baseMinutes to add extra buffer time based on task difficulty:
  // Examples if duration is left blank:
  // - Effort 1: 15 min * 1.2 = 18 min (+3 min buffer)
  // - Effort 2: 30 min * 1.4 = 42 min (+12 min buffer)
  // - Effort 3: 45 min * 1.7 = 76.5 min (+31.5 min buffer)
  // - Effort 4: 60 min * 2.0 = 120 min (+60 min buffer)
  // Example if user enters 20 min on Effort 3 (High):
  // - 20 min * 1.7 = 34 min (+14 min buffer)
    1: 1.2,
    2: 1.4,
    3: 1.7,
    4: 2.0,
  };

  const bufferedMinutesNeeded = baseMinutes * difficultyMultiplier[effort];

  if (minutesLeft < bufferedMinutesNeeded) return 'getting-tight!';
  if (minutesLeft < bufferedMinutesNeeded * 2.5) return 'on-time';
  return 'flexible';
}