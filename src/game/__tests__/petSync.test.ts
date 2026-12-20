// src/game/__tests__/petSync.test.ts
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const upsert = jest.fn(async (_row: Record<string, unknown>) => ({ error: null }));
jest.mock('@/lib/supabase', () => ({ supabase: { from: () => ({ upsert }) } }));

import { useAppState } from '../../moodiBrain/useAppState';
import { startPetSaving, stopPetSaving } from '../mochiBrain/petSync';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('petSync', () => {
  beforeEach(() => {
    stopPetSaving();
    upsert.mockClear();
  });

  it('saves once on start (creates the row on first sign-in)', async () => {
    startPetSaving('u1');
    await wait(0);
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert.mock.calls[0][0]).toMatchObject({ user_id: 'u1', treats_balance: 3, bond: 30 });
  });

  it('saves after feeding, once, half a second later', async () => {
    startPetSaving('u2');
    await wait(0);
    upsert.mockClear();
    useAppState.getState().feedPet(1);
    useAppState.getState().feedPet(1);
    expect(upsert).not.toHaveBeenCalled();
    await wait(600);
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert.mock.calls[0][0]).toMatchObject({ user_id: 'u2', treats_balance: 1 });
  });

  it('stops saving after sign-out', async () => {
    startPetSaving('u3');
    await wait(0);
    stopPetSaving();
    upsert.mockClear();
    useAppState.getState().feedPet(1);
    await wait(600);
    expect(upsert).not.toHaveBeenCalled();
  });
});
