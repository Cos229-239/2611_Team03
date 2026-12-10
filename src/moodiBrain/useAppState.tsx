// Import Zustand's store builder to manage live app state across all screens
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  FamilyRole,
  TaskEffort,
  TimingFeel,
  calculateTimingFeel,
  Task,
  PetRewardSync,
} from '../dataPoints/moodiData';
import {
  PetStats,
  PetEvent,
  STARTING_STATS,
  applyEvent,
} from './stats';

// Maps each 1-4 effort level to the exact number of treats a user earns
const EFFORT_TO_TREATS: Record<TaskEffort, number> = {
  1: 1, // small effort = 1 treat
  2: 2, // medium effort = 2 treats
  3: 4, // large effort = 4 treats
  4: 6, // overwhelming effort = 6 treats
};

// Happiness gained per treat fed to Mochi
const HAPPINESS_PER_TREAT = 4;
const MEAL_TREAT_COST = 3;
const SNACK_TREAT_COST = 1;
const MAX_DAILY_LOW_EFFORT_REWARDS = 3;
const FULLNESS_CAP = 90;
const HEALTH_DECAY_PER_HOUR = 4;

// Scales earned treats based on whether the task was completed on time
const calculateEarnedTreats = (task: Task, allTasks: Task[]): number => {
  const liveFeel = calculateTimingFeel(
    task.targetDate,
    task.targetTime,
    task.effort,
    task.estimatedMinutes
  );

  // Option 4: Late tasks earn fewer or zero treats
  let multiplier = 1;
  if (liveFeel === 'getting-tight!') multiplier = 0.5;
  if (liveFeel === 'oops!') return 0;

  // Option 1: Cap Low Effort (1-treat) payouts at 3 per day so users cannot farm unlimited treats
  if (task.effort === 1) {
    const rewardedLowEffortToday = allTasks.filter(
      (t) =>
        t.id !== task.id &&
        t.targetDate === task.targetDate &&
        t.effort === 1 &&
        t.progress === 'completed'
    ).length;
    if (rewardedLowEffortToday >= MAX_DAILY_LOW_EFFORT_REWARDS) {
      return 0;
    }
  }

  return Math.max(1, Math.round(task.treatReward * multiplier));
};

// Helper that formats today's local date as 'YYYY-MM-DD' for calendar matching
const getTodayISO = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Starter tasks loaded on launch so the calendar and task list show live demo data right away
const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Brush teeth & wash face',
    description: 'Morning routine before school or screen time',
    assignedTo: 'kid-1',
    createdBy: 'parent',
    targetDate: '2026-12-06',
    targetTime: '8:30 AM',
    timingFeel: 'on-time',
    effort: 1,
    treatReward: EFFORT_TO_TREATS[1],
    requiresReview: false,
    progress: 'planned',
  },
  {
    id: 'task-2',
    title: 'Finish 20 mins of reading',
    description: 'Read one chapter and tell Mom or Dad what happened',
    assignedTo: 'kid-1',
    createdBy: 'parent',
    targetDate: '2026-12-07',
    targetTime: '4:00 PM',
    timingFeel: 'flexible',
    effort: 2,
    treatReward: EFFORT_TO_TREATS[2],
    requiresReview: true,
    progress: 'planned',
  },
  {
    id: 'task-3',
    title: 'Clean up desk & backpack',
    description: 'Put folders away and plug in tablet',
    assignedTo: 'kid-1',
    createdBy: 'child',
    targetDate: '2026-12-08',
    targetTime: '6:30 PM',
    timingFeel: 'getting-tight!',
    effort: 3,
    treatReward: EFFORT_TO_TREATS[3],
    requiresReview: false,
    progress: 'crunch-time',
  },
];

export interface PhotoReviewItem {
  taskTitle: string;
  slot: 'before' | 'after';
  photoUri: string;
  beforeUri?: string;
  afterUri?: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'denied';
}

// Blueprint defining all state values and actions available to every screen
interface AppState {
  currentRole: FamilyRole;      // Active view mode ('child' or 'parent')
  tasks: Task[];                // Full list of family tasks across all dates
  selectedDate: string;
  userProfile: { displayName: string; userEmail: string };
  progressPhotos: { before: string; after: string };
  photoReview: PhotoReviewItem | null;
  activeBreakDownTask: string;         // 'YYYY-MM-DD' date currently highlighted on the calendar
  petSync: PetRewardSync;       // Shared treat wallet, streak count, and mood sync for Mochi
  petStats: PetStats;
  lastFedAt: number;           // Detailed 0-100 health, happiness, energy, and bond stats

  // Actions that UI screens can trigger
  setCurrentRole: (role: FamilyRole) => void;
  setSelectedDate: (date: string) => void;
  updateUserProfile: (profile: { displayName?: string; userEmail?: string }) => void;
  saveProgressPhoto: (slot: 'before' | 'after', uri: string) => void;
  approvePhotoReview: () => void;
  denyPhotoReview: () => void;
  setActiveBreakDownTask: (title: string) => void;
  awardBonusTreats: (treats: number) => void;
  addTask: (newTask: {
    title: string;
    description?: string;
    assignedTo: string;
    createdBy: FamilyRole;
    targetDate: string;
    targetTime?: string;
    timingFeel?: TimingFeel;
    effort: TaskEffort;
    requiresReview?: boolean;
  }) => void;
  completeTask: (taskId: string) => void;
  approveTask: (taskId: string) => void;
  feedPet: (
    treatsToFeed?: number,
    feedType?: 'PET_FED_FOOD' | 'PET_FED_SNACKS'
  ) => void;
  triggerPetEvent: (event: PetEvent) => void;
}

export const useAppState = create<AppState>()(
  persist(
    (set) => ({
  // Default initial state when the app opens
  currentRole: 'child',
  tasks: INITIAL_TASKS,
  selectedDate: getTodayISO(),
  userProfile: { displayName: 'Mochi Explorer', userEmail: 'family@moodi.app' },
  progressPhotos: { before: '', after: '' },
  photoReview: null,
  activeBreakDownTask: 'Clean My Desk',
  petSync: {
    treatsBalance: 3,
    happinessLevel: STARTING_STATS.happiness,
    streakDays: 2,
    isStreakActive: true,
  },
  petStats: { ...STARTING_STATS },
  lastFedAt: Date.now(),

  // Switches between Child Mission Board and Parent Planner/Review mode
  setCurrentRole: (role) => set({ currentRole: role }),

  // Updates which date is selected on the Week/Month calendar
  setSelectedDate: (date) => set({ selectedDate: date }),
  updateUserProfile: (profile) => set((state) => ({ userProfile: { ...state.userProfile, displayName: profile.displayName !== undefined ? profile.displayName.trim() : state.userProfile.displayName, userEmail: profile.userEmail !== undefined ? profile.userEmail.trim() : state.userProfile.userEmail } })),

  // Creates a new task, calculates its treat reward from effort, and adds it to the list
  addTask: (newTask) =>
    set((state) => {
      const created: Task = {
        id: `task-${Date.now()}`,
        title: newTask.title.trim(),
        description: newTask.description?.trim() || undefined,
        assignedTo: newTask.assignedTo,
        createdBy: newTask.createdBy,
        targetDate: newTask.targetDate,
        targetTime: newTask.targetTime?.trim() || undefined,
        timingFeel: newTask.timingFeel ?? calculateTimingFeel(newTask.targetDate, newTask.targetTime, newTask.effort),
        effort: newTask.effort,
        treatReward: EFFORT_TO_TREATS[newTask.effort],
        requiresReview: newTask.assignedTo === 'parent-1' ? false : Boolean(newTask.requiresReview) || newTask.effort >= 3,
        progress: 'planned',
      };
      return { tasks: [created, ...state.tasks] };
    }),

  // Marks a task complete (or holds it in 'pending-review' if a parent needs to check it first)
  completeTask: (taskId) =>
    set((state) => {
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target || target.progress === 'completed' || target.progress === 'pending-review') {
        return state;
      }

      // Hold treat payout until approveTask() is triggered by a parent
      if (target.requiresReview && target.assignedTo !== 'parent-1' && state.currentRole !== 'parent') {
        return {
          tasks: state.tasks.map((t) =>
            t.id === taskId ? { ...t, progress: 'pending-review' } : t
          ),
        };
      }

      // Immediately award treats and boost Mochi's stats
      const nextStats = applyEvent(state.petStats, { type: 'TASK_COMPLETED' });
      return {
        tasks: state.tasks.map((t) =>
          t.id === taskId ? { ...t, progress: 'completed' } : t
        ),
        petStats: nextStats,
        petSync: {
          ...state.petSync,
          treatsBalance: state.petSync.treatsBalance + calculateEarnedTreats(target, state.tasks),
          happinessLevel: nextStats.happiness,
          streakDays: state.petSync.isStreakActive
            ? state.petSync.streakDays
            : state.petSync.streakDays + 1,
          isStreakActive: true,
        },
      };
    }),

  // Parent action that approves a 'pending-review' task and releases the earned treats
  approveTask: (taskId) =>
    set((state) => {
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target || target.progress !== 'pending-review') {
        return state;
      }

      const nextStats = applyEvent(state.petStats, { type: 'TASK_COMPLETED' });
      return {
        tasks: state.tasks.map((t) =>
          t.id === taskId ? { ...t, progress: 'completed' } : t
        ),
        petStats: nextStats,
        petSync: {
          ...state.petSync,
          treatsBalance: state.petSync.treatsBalance + calculateEarnedTreats(target, state.tasks),
          happinessLevel: nextStats.happiness,
          isStreakActive: true,
        },
      };
    }),

  // Spends treats from the wallet to feed Mochi and raise health/happiness/energy
  feedPet: (treatsToFeed = 1, feedType = 'PET_FED_FOOD') =>
    set((state) => {
      if (state.petSync.treatsBalance < treatsToFeed || treatsToFeed <= 0) {
        return state;
      }

      const baseStats = applyEvent(state.petStats, { type: feedType });
      const boostedHappiness = Math.min(
        100,
        baseStats.happiness + treatsToFeed * HAPPINESS_PER_TREAT
      );
      const nextStats: PetStats = {
        ...baseStats,
        happiness: boostedHappiness,
      };

      return {
        petStats: nextStats,
        petSync: {
          ...state.petSync,
          treatsBalance: state.petSync.treatsBalance - treatsToFeed,
          happinessLevel: nextStats.happiness,
        },
      };
    }),

  // Direct hook for triggering any custom pet stat event (overdue task, rest, snack, etc.)
  saveProgressPhoto: (slot, uri) =>
    set((state) => {
      const nextPhotos = { ...state.progressPhotos, [slot]: uri };
      const titleMatch = state.activeBreakDownTask.trim().toLowerCase();
      const updatedTasks = state.tasks.map((t) =>
        t.assignedTo !== 'parent-1' &&
        t.progress !== 'completed' &&
        t.title.trim().toLowerCase() === titleMatch
          ? { ...t, progress: 'pending-review' as const }
          : t
      );
      return {
        progressPhotos: nextPhotos,
        tasks: updatedTasks,
        photoReview: {
          taskTitle: state.activeBreakDownTask,
          slot,
          photoUri: uri,
          beforeUri: nextPhotos.before || undefined,
          afterUri: nextPhotos.after || undefined,
          submittedAt: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
          status: 'pending',
        },
      };
    }),
  approvePhotoReview: () =>
    set((state) => {
      if (!state.photoReview || state.photoReview.status !== 'pending') return state;
      const titleMatch = state.photoReview.taskTitle.trim().toLowerCase();
      const matchedTask = state.tasks.find(
        (t) =>
          t.assignedTo !== 'parent-1' &&
          t.progress !== 'completed' &&
          t.title.trim().toLowerCase() === titleMatch
      );
      const earned = matchedTask ? calculateEarnedTreats(matchedTask, state.tasks) : 2;
      const nextStats = applyEvent(state.petStats, { type: 'TASK_COMPLETED' });
      return {
        photoReview: { ...state.photoReview, status: 'approved' },
        tasks: matchedTask
          ? state.tasks.map((t) =>
              t.id === matchedTask.id ? { ...t, progress: 'completed' } : t
            )
          : state.tasks,
        petStats: nextStats,
        petSync: {
          ...state.petSync,
          treatsBalance: state.petSync.treatsBalance + earned,
          happinessLevel: nextStats.happiness,
          isStreakActive: true,
        },
      };
    }),
  denyPhotoReview: () =>
    set((state) => {
      if (!state.photoReview || state.photoReview.status !== 'pending') return state;
      const titleMatch = state.photoReview.taskTitle.trim().toLowerCase();
      const updatedTasks = state.tasks.map((t) =>
        t.assignedTo !== 'parent-1' &&
        t.progress !== 'completed' &&
        t.title.trim().toLowerCase() === titleMatch
          ? { ...t, progress: 'planned' as const }
          : t
      );
      return {
        photoReview: { ...state.photoReview, status: 'denied' },
        tasks: updatedTasks,
        petSync: {
          ...state.petSync,
          treatsBalance: Math.max(0, state.petSync.treatsBalance - 1),
        },
      };
    }),
  setActiveBreakDownTask: (title) => set({ activeBreakDownTask: title.trim() || 'Clean My Desk' }),
  awardBonusTreats: (treats) => set((state) => { if (treats <= 0) return state; const nextStats = applyEvent(state.petStats, { type: 'TASK_COMPLETED' }); return { petStats: nextStats, petSync: { ...state.petSync, treatsBalance: state.petSync.treatsBalance + treats, happinessLevel: nextStats.happiness, isStreakActive: true } }; }),
  triggerPetEvent: (event) =>
    set((state) => {
      const nextStats = applyEvent(state.petStats, event);
      return {
        petStats: nextStats,
        petSync: {
          ...state.petSync,
          happinessLevel: nextStats.happiness,
        },
      };
    }),
    }),
    {
      name: 'moodi-app-state',
      storage: createJSONStorage(() => AsyncStorage),
            partialize: (state) => ({
        currentRole: state.currentRole,
        tasks: state.tasks,
        userProfile: state.userProfile,
        progressPhotos: state.progressPhotos,
        photoReview: state.photoReview,
        activeBreakDownTask: state.activeBreakDownTask,
        petSync: state.petSync,
        petStats: state.petStats,
        lastFedAt: state.lastFedAt,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state || !state.lastFedAt) return;
        const hoursElapsed = Math.floor((Date.now() - state.lastFedAt) / (1000 * 60 * 60));
        if (hoursElapsed >= 1) {
          const decay = hoursElapsed * HEALTH_DECAY_PER_HOUR;
          state.petStats = {
            ...state.petStats,
            health: Math.max(20, state.petStats.health - decay),
          };
          state.lastFedAt = Date.now();
        }
      },
    }
  )
);





