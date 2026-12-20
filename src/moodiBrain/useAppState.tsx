import { supabase } from '@/lib/supabase';
import { fetchRemotePetState, fetchRemoteTasks, upsertRemotePetState, upsertRemoteTask } from '@/lib/sync';
// Import Zustand's store builder to manage live app state across all screens
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  FamilyRole,
  PetRewardSync,
  Task,
  TaskEffort,
  TimingFeel,
  calculateTimingFeel,
} from '../dataPoints/moodiData';
import {
  PetEvent,
  PetStats,
  STARTING_STATS,
  applyEvent,
} from './stats';
import { publishMoodiEvent } from '@/lib/notifications';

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
  ownerId?: string | null;
  stagePhotoPaths?: Record<string, string>;
}

// Maps each 1-4 effort level to the exact number of treats a user earns
const EFFORT_TO_TREATS: Record<TaskEffort, number> = {
  1: 1, // small effort = 1 treat
  2: 2, // medium effort = 2 treats
  3: 4, // large effort = 4 treats
  4: 6, // overwhelming effort = 6 treats
};

// Happiness gained per treat fed to Mochi
const HAPPINESS_PER_TREAT = 2;
const MEAL_TREAT_COST = 1;
const SNACK_TREAT_COST = 1;
const MAX_DAILY_LOW_EFFORT_REWARDS = 3;
const FULLNESS_CAP = 90;
const HEALTH_DECAY_PER_HOUR = 6;
const ENERGY_REGEN_PER_HOUR = 5;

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

  const baseReward = task.treatReward || (task.effort === 4 ? 6 : task.effort === 3 ? 4 : task.effort === 2 ? 2 : 1);
  return Math.max(1, Math.round(baseReward * multiplier));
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
    createdBy: 'adult',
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
    createdBy: 'adult',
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

export interface BreakDownStepItem {
  id: string;
  title: string;
  prompt: string;
  photoUri: string;
  complete: boolean;
}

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
export interface ConnectedChild {
  id: string;
  displayName: string;
}

interface AppState {
  accountRole: FamilyRole;      // Original account role chosen at startup
  currentRole: FamilyRole;      // Active view mode ('child' or 'adult')
  connectedChildren: ConnectedChild[]; // Child accounts linked to this adult account
  tasks: Task[];                // Full list of family tasks across all dates
  selectedDate: string;
  userProfile: { displayName: string; userEmail: string };
  progressPhotos: { before: string; after: string };
  breakDownSteps: BreakDownStepItem[];
  photoReview: PhotoReviewItem | null;
  activeBreakDownTask: string;         // 'YYYY-MM-DD' date currently highlighted on the calendar
  petSync: PetRewardSync;       // Shared treat wallet, streak count, and mood sync for Mochi
  petStats: PetStats;
  lastFedAt: number;           // Detailed 0-100 health, happiness, energy, and bond stats
  breakdownProgress: Record<string, BreakdownProgress>;
  activeBreakdownSessionId: string | null;

  // Actions that UI screens can trigger
  setAccountRole: (role: FamilyRole) => void;
  setCurrentRole: (role: FamilyRole) => void;
  addConnectedChild: (child: ConnectedChild) => void;
  fetchConnectedChildren: () => Promise<void>;
  clearConnectedChildren: () => void;
  clearTasks: () => void;
  clearAccountPhotoState: () => void;
  setSelectedDate: (date: string) => void;
  updateUserProfile: (profile: { displayName?: string; userEmail?: string }) => void;
  saveProgressPhoto: (slot: 'before' | 'after', uri: string) => void;
  saveBreakDownPhoto: (id: string, uri: string) => void;
  toggleBreakDownStep: (id: string) => void;
  addBreakDownStep: () => void;
  removeBreakDownStep: (id: string) => void;
  resetBreakDownSteps: () => void;
  approvePhotoReview: () => void;
  denyPhotoReview: () => void;
  setActiveBreakDownTask: (title: string) => void;
  awardBonusTreats: (treats: number) => void;
  hydrateFromSupabase: (userId: string) => Promise<void>;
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
    timingFeel?: TimingFeel;
    effort: TaskEffort;
    requiresReview?: boolean;
  }) => void;
  updateTask: (
    taskId: string,
    updates: {
      title?: string;
      description?: string;
      assignedTo?: string;
      targetDate?: string;
      targetTime?: string;
      timingFeel?: TimingFeel;
      effort?: TaskEffort;
      estimatedMinutes?: number;
      requiresReview?: boolean;
    }
  ) => void;
  completeTask: (taskId: string) => void;
  undoCompleteTask: (taskId: string) => void;
  approveTask: (taskId: string) => void;
  feedPet: (
    treatsToFeed?: number,
    feedType?: 'PET_FED_FOOD' | 'PET_FED_SNACKS'
  ) => void;
  triggerPetEvent: (event: PetEvent) => void;
}

type CompletionState = Pick<AppState, 'tasks' | 'petStats' | 'petSync' | 'currentRole'>;

function getTaskCompletionUpdate(
  state: CompletionState,
  taskId: string
): Partial<Pick<AppState, 'tasks' | 'petStats' | 'petSync'>> | null {
  const target = state.tasks.find((task) => task.id === taskId);
  if (
    !target ||
    target.progress === 'completed' ||
    target.progress === 'pending-review'
  ) {
    return null;
  }

  if (target.requiresReview && target.assignedTo !== 'adult-1' && state.currentRole !== 'adult') {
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
      treatsBalance: state.petSync.treatsBalance + calculateEarnedTreats(target, state.tasks),
      happinessLevel: nextStats.happiness,
      streakDays: state.petSync.isStreakActive
        ? state.petSync.streakDays
        : state.petSync.streakDays + 1,
      isStreakActive: true,
    },
  };
}

export const useAppState = create<AppState>()(
  persist(
    (set) => ({
  // Default initial state when the app opens
  accountRole: 'child',
  currentRole: 'child',
  connectedChildren: [],
  tasks: INITIAL_TASKS,
  selectedDate: getTodayISO(),
  userProfile: { displayName: 'Mochi Explorer', userEmail: 'family@moodi.app' },
  progressPhotos: { before: '', after: '' },
  breakDownSteps: [
    {
      id: 'step-1',
      title: 'Easiest Part',
      prompt: 'Start here: snap the easiest part for a quick 2-minute momentum win.',
      photoUri: '',
      complete: false,
    },
    {
      id: 'step-2',
      title: 'Clearest Middle Step',
      prompt: 'Bridge step: snap what has to be done next to build toward the main task.',
      photoUri: '',
      complete: false,
    },
    {
      id: 'step-3',
      title: 'Hardest Part',
      prompt: 'Final boss: snap the hardest part you will tackle once momentum is rolling.',
      photoUri: '',
      complete: false,
    },
  ],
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
  breakdownProgress: {},
  activeBreakdownSessionId: null,

  // Switches between Child Mission Board and Adult Planner/Review mode
  setAccountRole: (role) => set({ accountRole: role, currentRole: role }),
  setCurrentRole: (role) => set({ currentRole: role }),
  addConnectedChild: (child) => {
    set((state) => ({
      connectedChildren: state.connectedChildren.some((c) => c.id === child.id)
        ? state.connectedChildren
        : [...state.connectedChildren, child],
    }));
    // grab logged in user id, or use adult-1 if testing logged out
    void supabase.auth.getUser().then(({ data }) => {
      const adultId = data.user?.id ?? 'adult-1';
      return supabase
        .from('connected_children')
        .upsert({ id: child.id, adult_id: adultId, display_name: child.displayName });
    })
      .then(({ error }) => {
        if (error) console.warn('Supabase addConnectedChild error:', error.message);
      });
  },
  fetchConnectedChildren: async () => {
    // grab logged in user id, or use adult-1 if testing logged out
    const { data: userData } = await supabase.auth.getUser();
    const adultId = userData.user?.id ?? 'adult-1';

    const { data, error } = await supabase
      .from('connected_children')
      .select('id, display_name')
      .eq('adult_id', adultId)
      .order('created_at', { ascending: true });
    if (error) {
      console.warn('Supabase fetchConnectedChildren error:', error.message);
      return;
    }
    set({
      connectedChildren: (data ?? []).map((row) => ({
        id: row.id,
        displayName: row.display_name,
      })),
    });
  },
  clearConnectedChildren: () => set({ connectedChildren: [] }),
  clearTasks: () => set({ tasks: [] }),
  clearAccountPhotoState: () =>
    set((state) => ({
      progressPhotos: { before: '', after: '' },
      breakDownSteps: state.breakDownSteps.map((step) => ({
        ...step,
        photoUri: '',
      })),
      photoReview: null,
    })),

  // Updates which date is selected on the Week/Month calendar
  setSelectedDate: (date) => set({ selectedDate: date }),
  updateUserProfile: (profile) => set((state) => ({ userProfile: { ...state.userProfile, displayName: profile.displayName !== undefined ? profile.displayName.trim() : state.userProfile.displayName, userEmail: profile.userEmail !== undefined ? profile.userEmail.trim() : state.userProfile.userEmail } })),

  saveBreakdownProgress: (sessionId, progress) =>
    set((state) => {
      const saved = state.breakdownProgress[sessionId];
      if (saved?.taskCompleted) {
        return {
          activeBreakdownSessionId: sessionId,
          breakdownProgress: {
            ...state.breakdownProgress,
            [sessionId]: {
              ...saved,
              ownerId: progress.ownerId ?? saved.ownerId,
              beforePhotoUri: progress.beforePhotoUri ?? saved.beforePhotoUri,
              afterPhotoUri: progress.afterPhotoUri ?? saved.afterPhotoUri,
              stagePhotoPaths: {
                ...saved.stagePhotoPaths,
                ...progress.stagePhotoPaths,
              },
            },
          },
        };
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
            ownerId: session.ownerId,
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

    if (completed) {
      const completedTask = useAppState
        .getState()
        .tasks.find((task) => task.id === taskId);
      void publishMoodiEvent({
        kind: 'task',
        title: 'Cleaning task completed',
        body: completedTask?.title ?? 'Your task is complete.',
        eventKey: `task-completed:${taskId}:${completionDate}`,
        taskId,
        sessionId,
        shareWithParents: true,
      }).catch((error) => {
        console.warn('[MoodiNotifications] breakdown completion event failed', error);
      });
      void publishMoodiEvent({
        kind: 'pet',
        title: 'Mochi earned a task reward',
        body: 'Mochi earned treats for your completed task.',
        eventKey: `task-reward:${taskId}:${completionDate}`,
        taskId,
        sessionId,
        shareWithParents: true,
      }).catch((error) => {
        console.warn('[MoodiNotifications] task reward event failed', error);
      });
    }

    return completed;
  },

  // Creates a new task, calculates its treat reward from effort, and adds it to the list
  addTask: (newTask) => {
    const createdTaskId = `task-${Date.now()}`;
    set((state) => {
      const created: Task = {
        id: createdTaskId,
        title: newTask.title.trim(),
        description: newTask.description?.trim() || undefined,
        assignedTo: newTask.assignedTo,
        createdBy: newTask.createdBy,
        targetDate: newTask.targetDate,
        targetTime: newTask.targetTime?.trim() || undefined,
        timingFeel: newTask.timingFeel ?? calculateTimingFeel(newTask.targetDate, newTask.targetTime, newTask.effort),
        effort: newTask.effort,
        treatReward: EFFORT_TO_TREATS[newTask.effort],
        requiresReview: newTask.assignedTo === 'adult-1' ? false : Boolean(newTask.requiresReview) || newTask.effort >= 3,
        progress: 'planned',
      };
      // Fire-and-forget sync to Supabase so local UI stays instant
      void (async () => {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) return;
        const { error: syncError } = await upsertRemoteTask({
          id: created.id,
          owner_id: data.user.id,
          assigned_to_child_id: created.assignedTo === 'adult-1' ? null : created.assignedTo,
          title: created.title,
          description: created.description ?? null,
          effort: created.effort,
          treat_reward: created.treatReward,
          progress: created.progress === 'planned' ? 'not_started' : (created.progress as any),
          due_date: created.targetDate,
          requires_photo_review: created.requiresReview,
        });
        if (syncError) throw syncError;
        await publishMoodiEvent({
          kind: 'task',
          title: 'A new task is ready',
          body: created.title,
          eventKey: `task-created:${created.id}`,
          taskId: created.id,
        });
      })().catch((error) => {
        console.warn('[MoodiNotifications] task creation sync failed', error);
      });

      return { tasks: [created, ...state.tasks] };
    });

  },

  // Updates an existing task's details and recalculates its treat reward when effort changes
  updateTask: (taskId, updates) =>
    set((state) => ({
      tasks: state.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextEffort = updates.effort ?? t.effort;
        return {
          ...t,
          ...updates,
          title: updates.title !== undefined ? updates.title.trim() : t.title,
          description:
            updates.description !== undefined
              ? updates.description.trim() || undefined
              : t.description,
          effort: nextEffort,
          treatReward: EFFORT_TO_TREATS[nextEffort],
        };
      }),
    })),

  // Marks a task complete (or holds it in 'pending-review' if an adult needs to check it first)
  completeTask: (taskId) => {
    const previous = useAppState.getState().tasks.find(
      (task) => task.id === taskId
    );
    set((state) => getTaskCompletionUpdate(state, taskId) ?? state);
    const updated = useAppState.getState().tasks.find(
      (task) => task.id === taskId
    );
    if (updated && previous?.progress !== updated.progress) {
      void (async () => {
        const { data, error } = await supabase.auth.getUser();
        if (error || !data.user) return;
        const { error: syncError } = await upsertRemoteTask({
          id: updated.id,
          owner_id: data.user.id,
          title: updated.title,
          effort: updated.effort,
          treat_reward: updated.treatReward,
          progress: updated.progress === 'planned' || updated.progress === 'planning' ? 'not_started' : (updated.progress as 'not_started' | 'in_progress' | 'pending-review' | 'completed'),
          due_date: updated.targetDate,
          requires_photo_review: updated.requiresReview,
        });
        if (syncError) throw syncError;
      })().catch((error) => {
        console.warn('[MoodiNotifications] task completion sync failed', error);
      });
      void publishMoodiEvent({
        kind: 'task',
        title:
          updated.progress === 'pending-review'
            ? 'Task sent for review'
            : 'Task completed',
        body: updated.title,
        eventKey: `task-progress:${updated.id}:${updated.progress}:${getTodayISO()}`,
        taskId: updated.id,
        shareWithParents: true,
      }).catch((error) => {
        console.warn('[MoodiNotifications] task-progress event failed', error);
      });
      if (updated.progress === 'completed') {
        void publishMoodiEvent({
          kind: 'pet',
          title: 'Mochi earned a task reward',
          body: 'Mochi earned treats for your completed task.',
          eventKey: `task-reward:${updated.id}:${getTodayISO()}`,
          taskId: updated.id,
          shareWithParents: true,
        }).catch((error) => {
          console.warn('[MoodiNotifications] task reward event failed', error);
        });
      }
    }
  },

  // Adult action that approves a 'pending-review' task and releases the earned treats
  approveTask: (taskId) => {
    const approvedTask = useAppState.getState().tasks.find(
      (task) => task.id === taskId && task.progress === 'pending-review'
    );
    if (!approvedTask) return;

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
    });
    if (approvedTask) {
      void (async () => {
        const { data, error } = await supabase.auth.getUser();
        if (error || !data.user) return;
        const { error: syncError } = await upsertRemoteTask({
          id: approvedTask.id,
          owner_id: data.user.id,
          title: approvedTask.title,
          effort: approvedTask.effort,
          treat_reward: approvedTask.treatReward,
          progress: 'completed',
          due_date: approvedTask.targetDate,
          requires_photo_review: approvedTask.requiresReview,
        });
        if (syncError) throw syncError;
      })().catch((error) => {
        console.warn('[MoodiNotifications] task approval sync failed', error);
      });
      void publishMoodiEvent({
        kind: 'task',
        title: 'Task approved',
        body: approvedTask.title,
        eventKey: `task-approved:${approvedTask.id}:${getTodayISO()}`,
        taskId: approvedTask.id,
        shareWithParents: true,
      }).catch((error) => {
        console.warn('[MoodiNotifications] task-approved event failed', error);
      });
      void publishMoodiEvent({
        kind: 'pet',
        title: 'Mochi task reward unlocked',
        body: 'Your task was approved and Mochi earned treats.',
        eventKey: `task-approved-reward:${approvedTask.id}:${getTodayISO()}`,
        taskId: approvedTask.id,
      }).catch((error) => {
        console.warn('[MoodiNotifications] task-approved reward event failed', error);
      });
    }
  },

  // Reverts a 'completed' or 'pending-review' task back to 'in_progress' and refunds earned treats if completed
  undoCompleteTask: (taskId) =>
    set((state) => {
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target || (target.progress !== 'completed' && target.progress !== 'pending-review')) {
        return state;
      }

      const refundTreats = target.progress === 'completed' ? calculateEarnedTreats(target, state.tasks) : 0;
      const nextProgress: Task['progress'] = 'planned';
      const updatedTasks: Task[] = state.tasks.map((t) =>
        t.id === taskId ? { ...t, progress: nextProgress } : t
      );

      return {
        tasks: updatedTasks,
        petSync: {
          ...state.petSync,
          treatsBalance: Math.max(0, state.petSync.treatsBalance - refundTreats),
        },
      };
    }),

  // Spends treats from the wallet to feed Mochi and raise health/happiness/energy
  feedPet: (treatsToFeed = 1, feedType = 'PET_FED_FOOD') => {
    let fed = false;
    set((state) => {
      if (state.petSync.treatsBalance < treatsToFeed || treatsToFeed <= 0) {
        return state;
      }
      if (
        feedType === 'PET_FED_SNACKS' &&
        (state.petStats.energy >= FULLNESS_CAP || state.petStats.happiness >= FULLNESS_CAP)
      ) {
        return state;
      }
      fed = true;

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
    });
    if (fed) {
      void publishMoodiEvent({
        kind: 'pet',
        title: 'Mochi got a treat',
        body:
          feedType === 'PET_FED_SNACKS'
            ? 'You gave Mochi a snack.'
            : 'You fed Mochi.',
        eventKey: `pet-feed:${Date.now()}`,
        shareWithParents: true,
      }).catch((error) => {
        console.warn('[MoodiNotifications] pet-feed event failed', error);
      });
      const updated = useAppState.getState();
      void supabase.auth.getUser().then(({ data }) => {
        const userId = data.user?.id;
        if (!userId) return;
        return upsertRemotePetState({
          user_id: userId,
          health: updated.petStats.health,
          happiness: updated.petStats.happiness,
          energy: updated.petStats.energy,
          bond: updated.petStats.bond,
          treats_balance: updated.petSync.treatsBalance,
          streak_days: updated.petSync.streakDays,
          is_streak_active: updated.petSync.isStreakActive,
        });
      }).catch((error) => {
        console.warn('[MoodiSync] feedPet upsert failed', error);
      });
    }
  },

  // Direct hook for triggering any custom pet stat event (overdue task, rest, snack, etc.)
  saveBreakDownPhoto: (id, uri) =>
    set((state) => {
      const updatedSteps = state.breakDownSteps.map((step) =>
        step.id === id ? { ...step, photoUri: uri } : step
      );
      const firstBefore =
        updatedSteps.find((s) => s.photoUri)?.photoUri || state.progressPhotos.before;
      return {
        breakDownSteps: updatedSteps,
        progressPhotos: { ...state.progressPhotos, before: firstBefore },
      };
    }),
  toggleBreakDownStep: (id) => {
    let checklistCompleted = false;
    let checklistTask = '';
    set((state) => {
      const target = state.breakDownSteps.find((s) => s.id === id);
      if (!target) return state;
      const becomingComplete = !target.complete;
      const updatedSteps = state.breakDownSteps.map((s) =>
        s.id === id ? { ...s, complete: becomingComplete } : s
      );
      checklistCompleted =
        becomingComplete &&
        updatedSteps.length > 0 &&
        updatedSteps.every((step) => step.complete);
      checklistTask = state.activeBreakDownTask;
      if (!becomingComplete) {
        return { breakDownSteps: updatedSteps };
      }
      const nextStats = applyEvent(state.petStats, { type: 'TASK_COMPLETED' });
      return {
        breakDownSteps: updatedSteps,
        petStats: nextStats,
        petSync: {
          ...state.petSync,
          treatsBalance: state.petSync.treatsBalance + 1,
          happinessLevel: nextStats.happiness,
          isStreakActive: true,
        },
      };
    });
    if (checklistCompleted) {
      void publishMoodiEvent({
        kind: 'milestone',
        title: 'Checklist complete',
        body: `${checklistTask} is ready for its final photo.`,
        eventKey: `checklist-complete:${checklistTask}:${getTodayISO()}`,
        shareWithParents: true,
      }).catch((error) => {
        console.warn('[MoodiNotifications] checklist-complete event failed', error);
      });
    }
  },
  addBreakDownStep: () =>
    set((state) => {
      const nextNum = state.breakDownSteps.length + 1;
      const bridgePrompts = [
        'Snap what needs to be cleared or prepped to reach the next step.',
        'Take a photo of the next small spot you can finish in 2 minutes.',
        'What is blocking the next part? Snap it so you can knock it out next.',
        'Snap the final detail needed before taking your After Proof photo.',
      ];
      const prompt = bridgePrompts[(nextNum - 4) % bridgePrompts.length];
      const newBridgeStep = {
        id: `step-${Date.now()}`,
        title: 'Next Bridge Step',
        prompt,
        photoUri: '',
        complete: false,
      };
      const beforeFinal = state.breakDownSteps.slice(0, -1);
      const finalStep = state.breakDownSteps[state.breakDownSteps.length - 1];
      return {
        breakDownSteps: finalStep
          ? [...beforeFinal, newBridgeStep, finalStep]
          : [newBridgeStep],
      };
    }),
  removeBreakDownStep: (id) =>
    set((state) => {
      if (state.breakDownSteps.length <= 3) return state;
      const updatedSteps = state.breakDownSteps.filter((s) => s.id !== id);
      const firstBefore = updatedSteps.find((s) => s.photoUri)?.photoUri || '';
      return {
        breakDownSteps: updatedSteps,
        progressPhotos: { ...state.progressPhotos, before: firstBefore },
      };
    }),
  resetBreakDownSteps: () =>
    set((state) => ({
      breakDownSteps: state.breakDownSteps.slice(0, 3).map((s) => ({
        ...s,
        photoUri: '',
        complete: false,
      })),
    })),
  saveProgressPhoto: (slot, uri) =>
    set((state) => {
      const nextPhotos = { ...state.progressPhotos, [slot]: uri };
      const titleMatch = state.activeBreakDownTask.trim().toLowerCase();
      const updatedTasks = state.tasks.map((t) =>
        t.assignedTo !== 'adult-1' &&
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
          beforeUri: state.breakDownSteps.find((s) => s.photoUri)?.photoUri || nextPhotos.before || undefined,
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
          t.assignedTo !== 'adult-1' &&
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
        t.assignedTo !== 'adult-1' &&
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
    awardBonusTreats: (treats) => {
      let awarded = false;
      set((state) => {
        if (treats <= 0) return state;
        awarded = true;
        const nextStats = applyEvent(state.petStats, { type: 'TASK_COMPLETED' });
        return {
          petStats: nextStats,
          petSync: {
            ...state.petSync,
            treatsBalance: state.petSync.treatsBalance + treats,
            happinessLevel: nextStats.happiness,
            isStreakActive: true,
          },
        };
      });
      if (awarded) {
        void publishMoodiEvent({
          kind: 'encouragement',
          title: 'Mochi bonus earned',
          body: `You earned ${treats} bonus treat${treats === 1 ? '' : 's'}!`,
          eventKey: `mochi-bonus:${Date.now()}`,
          shareWithParents: true,
        }).catch((error) => {
          console.warn('[MoodiNotifications] Mochi bonus event failed', error);
        });
      }
    },

  // Pulls latest tasks and pet_state from Supabase on login/startup
  hydrateFromSupabase: async (userId: string) => {
    const [tasksResult, petResult, profileResult] = await Promise.all([
      fetchRemoteTasks(),
      fetchRemotePetState(userId),
      supabase.from('profiles').select('role').eq('id', userId).maybeSingle(),
    ]);
    if (profileResult.error) {
      throw new Error(`Account role could not be loaded: ${profileResult.error.message}`);
    }
    const remoteTasks = tasksResult.data;
    const remotePet = petResult.data;
    const remoteProfile = profileResult.data;

    set((state) => {
      const next: Partial<typeof state> = {};

      if (remoteProfile?.role === 'adult' || remoteProfile?.role === 'child') {
        next.accountRole = remoteProfile.role;
        next.currentRole = remoteProfile.role;
      }

      if (remotePet) {
        const lastUpdatedMs = remotePet.updated_at ? Date.parse(remotePet.updated_at) : NaN;
        const hoursElapsed = Number.isNaN(lastUpdatedMs)
          ? 0
          : Math.max(0, Math.floor((Date.now() - lastUpdatedMs) / (1000 * 60 * 60)));

        next.petStats = {
          ...state.petStats,
          health: Math.max(20, remotePet.health - hoursElapsed * HEALTH_DECAY_PER_HOUR),
          happiness: remotePet.happiness,
          energy: Math.min(100, remotePet.energy + hoursElapsed * ENERGY_REGEN_PER_HOUR),
          bond: typeof remotePet.bond === 'number' ? remotePet.bond : (state.petStats.bond ?? STARTING_STATS.bond),
        };
        next.petSync = {
          ...state.petSync,
          treatsBalance: remotePet.treats_balance,
          streakDays: remotePet.streak_days,
          isStreakActive: remotePet.is_streak_active,
          happinessLevel: remotePet.happiness,
        };
      }

      next.tasks = remoteTasks.map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description ?? undefined,
        assignedTo: t.assigned_to_child_id ?? 'adult-1',
        createdBy: 'adult',
        targetDate: t.due_date ?? new Date().toISOString().split('T')[0],
        timingFeel: calculateTimingFeel(t.due_date ?? new Date().toISOString().split('T')[0], undefined, t.effort as TaskEffort),
        effort: t.effort as TaskEffort,
        treatReward: t.treat_reward,
        requiresReview: Boolean(t.requires_photo_review),
        progress: t.progress === 'not_started' ? 'planned' : t.progress,
      }));

      return next;
    });
  },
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
      // Safely merge persisted slices onto current defaults so schema additions don't drop keys
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<typeof currentState>;
        return {
          ...currentState,
          ...persisted,
          userProfile: {
            ...currentState.userProfile,
            ...(persisted.userProfile ?? {}),
          },
          petStats: {
            ...currentState.petStats,
            ...(persisted.petStats ?? {}),
          },
          petSync: {
            ...currentState.petSync,
            ...(persisted.petSync ?? {}),
          },
          tasks: Array.isArray(persisted.tasks) ? persisted.tasks : currentState.tasks,
          breakdownProgress:
            persisted.breakdownProgress ?? currentState.breakdownProgress,
          activeBreakdownSessionId:
            persisted.activeBreakdownSessionId ?? currentState.activeBreakdownSessionId,
          // progressPhotos is an object ({ before, after }), so merge keys safely instead of Array.isArray
          progressPhotos: {
            ...currentState.progressPhotos,
            ...(persisted.progressPhotos ?? {}),
          },
        };
      },
            partialize: (state) => ({
        accountRole: state.accountRole,
        currentRole: state.currentRole,
        connectedChildren: state.connectedChildren,
        tasks: state.tasks,
        userProfile: state.userProfile,
        progressPhotos: state.progressPhotos,
        breakdownProgress: state.breakdownProgress,
        activeBreakdownSessionId: state.activeBreakdownSessionId,
        breakDownSteps: state.breakDownSteps,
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



















