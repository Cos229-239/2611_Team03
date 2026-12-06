// Import Zustand's store builder to manage live app state across all screens
import { create } from 'zustand';
import {
  FamilyRole,
  TaskEffort,
  TimingFeel,
  Task,
  PetRewardSync,
} from '../dataPoints/moodiData';
import {
  PetStats,
  PetEvent,
  STARTING_STATS,
  applyEvent,
} from './stats';

export interface BreakdownStep {
  id: string;
  label: string;
  description: string;
  icon: string;
  complete: boolean;
}

export interface BreakdownProgress {
  taskName: string;
  categoryName: string;
  steps: BreakdownStep[];
  progressPercent: number;
  beforePhotoUri: string | null;
  afterPhotoUri: string | null;
  earnedRewardPoints: number;
  taskCompleted: boolean;
  completionDate: string | null;
  linkedTaskId: string | null;
}

// Maps each 1-4 effort level to the exact number of treats a user earns
const EFFORT_TO_TREATS: Record<TaskEffort, number> = {
  1: 1, // small effort = 1 treat
  2: 2, // medium effort = 2 treats
  3: 4, // large effort = 4 treats
  4: 6, // overwhelming effort = 6 treats
};

// Happiness gained per treat fed to Mochi
const HAPPINESS_PER_TREAT = 8;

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
    targetDate: getTodayISO(),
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
    targetDate: getTodayISO(),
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
    targetDate: getTodayISO(),
    targetTime: '6:30 PM',
    timingFeel: 'getting-tight!',
    effort: 3,
    treatReward: EFFORT_TO_TREATS[3],
    requiresReview: false,
    progress: 'crunch-time',
  },
];

// Blueprint defining all state values and actions available to every screen
interface AppState {
  currentRole: FamilyRole;      // Active view mode ('child' or 'parent')
  tasks: Task[];                // Full list of family tasks across all dates
  selectedDate: string;         // 'YYYY-MM-DD' date currently highlighted on the calendar
  petSync: PetRewardSync;       // Shared treat wallet, streak count, and mood sync for Mochi
  petStats: PetStats;           // Detailed 0-100 health, happiness, energy, and bond stats
  breakdownProgress: Record<string, BreakdownProgress>;
  activeBreakdownSessionId: string | null;

  // Actions that UI screens can trigger
  setCurrentRole: (role: FamilyRole) => void;
  setSelectedDate: (date: string) => void;
  saveBreakdownProgress: (
    sessionId: string,
    progress: BreakdownProgress
  ) => void;
  completeBreakdownSession: (
    sessionId: string,
    taskId: string,
    completionDate: string
  ) => boolean;
  addTask: (newTask: {
    title: string;
    description?: string;
    assignedTo: string;
    createdBy: FamilyRole;
    targetDate: string;
    targetTime?: string;
    timingFeel: TimingFeel;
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

type CompletionState = Pick<AppState, 'tasks' | 'petStats' | 'petSync'>;

function getTaskCompletionUpdate(
  state: CompletionState,
  taskId: string
): Partial<CompletionState> | null {
  const target = state.tasks.find((task) => task.id === taskId);
  if (
    !target ||
    target.progress === 'completed' ||
    target.progress === 'pending-review'
  ) {
    return null;
  }

  if (target.requiresReview) {
    return {
      tasks: state.tasks.map((task) =>
        task.id === taskId
          ? { ...task, progress: 'pending-review' }
          : task
      ),
    };
  }

  const nextStats = applyEvent(state.petStats, { type: 'TASK_COMPLETED' });
  return {
    tasks: state.tasks.map((task) =>
      task.id === taskId ? { ...task, progress: 'completed' } : task
    ),
    petStats: nextStats,
    petSync: {
      ...state.petSync,
      treatsBalance: state.petSync.treatsBalance + target.treatReward,
      happinessLevel: nextStats.happiness,
      streakDays: state.petSync.isStreakActive
        ? state.petSync.streakDays
        : state.petSync.streakDays + 1,
      isStreakActive: true,
    },
  };
}

export const useAppState = create<AppState>((set) => ({
  // Default initial state when the app opens
  currentRole: 'child',
  tasks: INITIAL_TASKS,
  selectedDate: getTodayISO(),
  petSync: {
    treatsBalance: 3,
    happinessLevel: STARTING_STATS.happiness,
    streakDays: 2,
    isStreakActive: true,
  },
  petStats: { ...STARTING_STATS },
  breakdownProgress: {},
  activeBreakdownSessionId: null,

  // Switches between Child Mission Board and Parent Planner/Review mode
  setCurrentRole: (role) => set({ currentRole: role }),

  // Updates which date is selected on the Week/Month calendar
  setSelectedDate: (date) => set({ selectedDate: date }),

  saveBreakdownProgress: (sessionId, progress) =>
    set((state) => {
      if (state.breakdownProgress[sessionId]?.taskCompleted) {
        return { activeBreakdownSessionId: sessionId };
      }

      return {
        breakdownProgress: {
          ...state.breakdownProgress,
          [sessionId]: progress,
        },
        activeBreakdownSessionId: sessionId,
      };
    }),

  completeBreakdownSession: (sessionId, taskId, completionDate) => {
    let completed = false;

    set((state) => {
      const session = state.breakdownProgress[sessionId];
      const target = state.tasks.find((task) => task.id === taskId);
      if (
        !session ||
        session.taskCompleted ||
        !session.afterPhotoUri ||
        session.steps.length === 0 ||
        session.steps.some((step) => !step.complete) ||
        !target ||
        target.requiresReview ||
        target.progress === 'completed' ||
        target.progress === 'pending-review'
      ) {
        return state;
      }

      const taskUpdate = getTaskCompletionUpdate(state, taskId);
      if (!taskUpdate) {
        return state;
      }

      completed = true;
      return {
        ...taskUpdate,
        breakdownProgress: {
          ...state.breakdownProgress,
          [sessionId]: {
            ...session,
            progressPercent: 100,
            earnedRewardPoints: target.treatReward,
            taskCompleted: true,
            completionDate,
            linkedTaskId: taskId,
          },
        },
        activeBreakdownSessionId: sessionId,
      };
    });

    return completed;
  },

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
        timingFeel: newTask.timingFeel,
        effort: newTask.effort,
        treatReward: EFFORT_TO_TREATS[newTask.effort],
        requiresReview: Boolean(newTask.requiresReview),
        progress: 'planned',
      };
      return { tasks: [created, ...state.tasks] };
    }),

  // Marks a task complete (or holds it in 'pending-review' if a parent needs to check it first)
  completeTask: (taskId) =>
    set((state) => getTaskCompletionUpdate(state, taskId) ?? state),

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
          treatsBalance: state.petSync.treatsBalance + target.treatReward,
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
}));
