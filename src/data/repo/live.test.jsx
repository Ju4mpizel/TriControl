import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { notifyTables, onLiveError, useLive } from './live.js';

describe('useLive', () => {
  it('undefined mientras carga y el valor después', async () => {
    const { result } = renderHook(() => useLive(async () => 'hola', ['a'], ['events']));
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBe('hola'));
  });

  it('null si la consulta dice que no existe', async () => {
    const { result } = renderHook(() => useLive(async () => null, ['x'], ['events']));
    await waitFor(() => expect(result.current).toBeNull());
  });

  it('vuelve a consultar cuando cambia una de sus tablas, sin pasar por undefined', async () => {
    let n = 0;
    const fetcher = vi.fn(async () => (n += 1));
    const { result } = renderHook(() => useLive(fetcher, ['k'], ['lane_assignments']));
    await waitFor(() => expect(result.current).toBe(1));

    act(() => notifyTables(['registrations']));
    expect(fetcher).toHaveBeenCalledTimes(1);

    act(() => notifyTables(['lane_assignments']));
    expect(result.current).toBe(1);
    await waitFor(() => expect(result.current).toBe(2));
  });

  it('con otros deps vuelve a undefined hasta tener el valor nuevo', async () => {
    const { result, rerender } = renderHook(({ id }) => useLive(async () => id, [id], ['races']), {
      initialProps: { id: 'r1' },
    });
    await waitFor(() => expect(result.current).toBe('r1'));
    rerender({ id: 'r2' });
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBe('r2'));
  });

  it('con keepPrevious mantiene el valor anterior mientras llega el nuevo', async () => {
    const { result, rerender } = renderHook(
      ({ ids }) => useLive(async () => ids.join('+'), [ids], ['profiles'], { keepPrevious: true }),
      { initialProps: { ids: ['a'] } },
    );
    await waitFor(() => expect(result.current).toBe('a'));
    rerender({ ids: ['a', 'b'] });
    expect(result.current).toBe('a');
    await waitFor(() => expect(result.current).toBe('a+b'));
  });

  it('un error al volver a consultar no borra el valor que ya había', async () => {
    onLiveError(() => {});
    let fail = false;
    const { result } = renderHook(() =>
      useLive(
        async () => {
          if (fail) throw new Error('sin red');
          return 'ok';
        },
        ['err-keep'],
        ['timing_events'],
      ),
    );
    await waitFor(() => expect(result.current).toBe('ok'));
    fail = true;
    act(() => notifyTables(['timing_events']));
    await new Promise((r) => setTimeout(r, 0));
    expect(result.current).toBe('ok');
  });

  it('avisa los errores', async () => {
    const handler = vi.fn();
    onLiveError(handler);
    renderHook(() =>
      useLive(
        async () => {
          throw new Error('sin red');
        },
        ['e'],
        ['events'],
      ),
    );
    await waitFor(() => expect(handler).toHaveBeenCalledWith(expect.any(Error)));
  });
});
