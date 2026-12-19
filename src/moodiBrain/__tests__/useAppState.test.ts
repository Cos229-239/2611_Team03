import { beforeEach, describe, expect, test } from '@jest/globals';
import {
  BreakdownProgress,
  BreakdownStep,
  useAppState,
} from '../useAppState';

const sessionId = 'breakdown-test-session';
const taskTitle = 'Breakdown reward test';

const createSteps = (complete: boolean): BreakdownStep[] => [
  {
    id: 'remove-trash',
    label: 'Remove trash',
    description: 'Clear the desk',
    icon: 'trash',
    complete,
  },
  {
    id: 'put-books-away',
    label: 'Put books away',
    description: 'Return books',
    icon: 'book',
    complete,
  },
  {
    id: 'organize-papers',
    label: 'Organize loose papers',
    description: 'Sort papers',
    icon: 'paper',
    complete,
  },
  {
    id: 'remove-cups',
    label: 'Remove cups',
    description: 'Clear cups',
    icon: 'cup',
    complete,
  },
  {
    id: 'wipe-desk',
    label: 'Wipe the desk',
    description: 'Wipe the surface',
    icon: 'desk',
    complete,
  },
];

const createProgress = (
  steps: BreakdownStep[],
  afterPhotoUri: string | null
): BreakdownProgress => ({
  taskName: taskTitle,
  categoryName: 'Home / Cleaning',
  steps,
  progressPercent: Math.round(
    (steps.filter((step) => step.complete).length / steps.length) * 100
  ),
  beforePhotoUri: null,
  afterPhotoUri,
  earnedRewardPoints: 0,
  taskCompleted: false,
  completionDate: null,
  linkedTaskId: null,
});

describe('breakdown task completion', () => {
  beforeEach(() => {
    useAppState.setState(useAppState.getInitialState(), true);
  });

  test('requires every step and an after photo before completion', () => {
    const state = useAppState.getState();
    state.addTask({
      title: taskTitle,
      assignedTo: 'kid-1',
      createdBy: 'child',
      targetDate: state.selectedDate,
      timingFeel: 'flexible',
      effort: 1,
    });
    const task = useAppState
      .getState()
      .tasks.find((candidate) => candidate.title === taskTitle);
    if (!task) {
      throw new Error('Test task was not added.');
    }

    useAppState.getState().saveBreakdownProgress(
      sessionId,
      createProgress(createSteps(false), 'file:///after-photo.jpg')
    );

    expect(
      useAppState
        .getState()
        .completeBreakdownSession(sessionId, task.id, '2026-01-01')
    ).toBe(false);

    useAppState.getState().saveBreakdownProgress(
      sessionId,
      createProgress(createSteps(true), null)
    );
    expect(
      useAppState
        .getState()
        .completeBreakdownSession(sessionId, task.id, '2026-01-01')
    ).toBe(false);
    expect(useAppState.getState().tasks.find(({ id }) => id === task.id)?.progress)
      .toBe('planned');
  });

  test('awards the linked task reward once after all steps and the photo are saved', () => {
    const state = useAppState.getState();
    state.addTask({
      title: taskTitle,
      assignedTo: 'kid-1',
      createdBy: 'child',
      targetDate: state.selectedDate,
      timingFeel: 'flexible',
      effort: 1,
    });
    const task = useAppState
      .getState()
      .tasks.find((candidate) => candidate.title === taskTitle);
    if (!task) {
      throw new Error('Test task was not added.');
    }

    const startingTreats = useAppState.getState().petSync.treatsBalance;
    useAppState.getState().saveBreakdownProgress(
      sessionId,
      createProgress(createSteps(true), 'file:///after-photo.jpg')
    );

    expect(
      useAppState
        .getState()
        .completeBreakdownSession(sessionId, task.id, '2026-01-01')
    ).toBe(true);

    const completed = useAppState.getState();
    expect(completed.breakdownProgress[sessionId]).toMatchObject({
      progressPercent: 100,
      earnedRewardPoints: task.treatReward,
      taskCompleted: true,
      completionDate: '2026-01-01',
      linkedTaskId: task.id,
    });
    expect(completed.petSync.treatsBalance).toBe(
      startingTreats + task.treatReward
    );

    expect(
      completed.completeBreakdownSession(sessionId, task.id, '2026-01-02')
    ).toBe(false);
    expect(useAppState.getState().petSync.treatsBalance).toBe(
      startingTreats + task.treatReward
    );
  });
});
