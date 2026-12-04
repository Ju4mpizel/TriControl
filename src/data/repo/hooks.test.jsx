import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { db } from '../db.js';
import { clearAllData, loadSeed, useDataSummary } from './devData.js';
import { useEvent } from './events.js';
import { useUser } from './users.js';
import { useWave } from './waves.js';

beforeEach(async () => {
  await clearAllData();
  await loadSeed();
});

describe('hooks de un solo registro', () => {
  it.each([
    ['useEvent', useEvent],
    ['useWave', useWave],
    ['useUser', useUser],
  ])('%s devuelve undefined mientras carga y null si no existe', async (_name, useOne) => {
    const { result } = renderHook(() => useOne('no-existe'));
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBeNull());
  });

  it('useEvent devuelve el evento cuando existe', async () => {
    const [event] = await db.events.toArray();
    const { result } = renderHook(() => useEvent(event.id));
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toMatchObject({ id: event.id }));
  });
});

describe('useDataSummary', () => {
  it('cuenta lo cargado y marca los datos de prueba', async () => {
    const { result } = renderHook(() => useDataSummary());
    await waitFor(() =>
      expect(result.current).toEqual({
        seeded: true,
        events: 1,
        categories: 2,
        waves: 2,
        participants: 25,
        users: 6,
      }),
    );
  });
});
