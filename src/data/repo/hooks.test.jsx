import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { db } from '../db.js';
import { clearAllData, loadSeed, useDataSummary } from './devData.js';
import { useEvent } from './events.js';
import { useUser } from './users.js';
import { useRace, useRaces, useWave } from './waves.js';

beforeEach(async () => {
  await clearAllData();
  await loadSeed();
});

describe('hooks de un solo registro', () => {
  it.each([
    ['useEvent', useEvent],
    ['useWave', useWave],
    ['useUser', useUser],
    ['useRace', useRace],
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

describe('useRaces', () => {
  it('devuelve una distancia para el evento 1 y dos para el evento 2', async () => {
    const events = await db.events.toArray();
    const byName = Object.fromEntries(events.map((e) => [e.name, e.id]));
    const one = renderHook(() => useRaces(byName['Triatlón Departamental']));
    const two = renderHook(() => useRaces(byName['Copa Valle']));
    await waitFor(() => expect(one.result.current).toHaveLength(1));
    await waitFor(() =>
      expect(two.result.current.map((r) => r.name)).toEqual(['Olímpico', 'Súper Sprint']),
    );
  });
});

describe('useDataSummary', () => {
  it('cuenta lo cargado y marca los datos de prueba', async () => {
    const { result } = renderHook(() => useDataSummary());
    await waitFor(() =>
      expect(result.current).toEqual({
        seeded: true,
        events: 2,
        races: 3,
        categories: 10,
        waves: 4,
        participants: 37,
        users: 6,
      }),
    );
  });
});
