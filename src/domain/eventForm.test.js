import { describe, expect, it } from 'vitest';
import {
  emptyEventForm,
  formFromConfig,
  lanesBetween,
  moveItem,
  poolSummary,
  toEventConfig,
  validateEventForm,
} from './eventForm.js';

const ids = () => {
  let n = 0;
  return () => `id${(n += 1)}`;
};
const form = (over = {}) => ({ ...emptyEventForm('2026-12-20'), name: 'Departamental', ...over });

describe('emptyEventForm', () => {
  it('arranca en Sprint, piscina de 50 m, carriles 1 a 6', () => {
    const f = emptyEventForm('2026-12-20');
    expect(f).toMatchObject({
      date: '2026-12-20',
      modality: 'sprint',
      swimDistance: '750',
      swimType: 'pool',
      poolLength: '50',
      laneFrom: '1',
      laneTo: '6',
      countdownSeconds: 5,
    });
  });
});

describe('poolSummary', () => {
  it('calcula los largos en vivo', () => {
    expect(poolSummary({ swimDistance: '750', poolLength: '50' })).toEqual({
      ok: true,
      text: '750 m = 15 largos',
    });
    expect(poolSummary({ swimDistance: '25', poolLength: '25' }).text).toBe('25 m = 1 largo');
  });
  it('avisa si la distancia no es múltiplo', () => {
    expect(poolSummary({ swimDistance: '750', poolLength: '33' })).toEqual({
      ok: false,
      text: '750 m no es múltiplo de una piscina de 33 m.',
    });
  });
  it('sin números no dice nada', () => {
    expect(poolSummary({ swimDistance: '', poolLength: '50' })).toEqual({ ok: false, text: '' });
  });
});

describe('validateEventForm', () => {
  it('un formulario completo no tiene errores', () => {
    expect(validateEventForm(form())).toEqual({});
  });
  it('pide nombre y distancia', () => {
    const e = validateEventForm(form({ name: ' ', swimDistance: '' }));
    expect(e.name).toBe('Falta el nombre.');
    expect(e.swimDistance).toBeDefined();
  });
  it('el largo de piscina debe dar largos enteros', () => {
    expect(validateEventForm(form({ poolLength: '33' })).poolLength).toMatch(/no es múltiplo/);
  });
  it('los carriles van del menor al mayor', () => {
    expect(validateEventForm(form({ laneFrom: '7', laneTo: '2' })).lanes).toMatch(/mayor/);
    expect(validateEventForm(form({ laneFrom: '', laneTo: '6' })).lanes).toBeDefined();
  });
  it('el cupo es opcional, pero si se escribe es un número', () => {
    expect(validateEventForm(form({ maxParticipants: '' })).maxParticipants).toBeUndefined();
    expect(validateEventForm(form({ maxParticipants: 'mil' })).maxParticipants).toBeDefined();
  });
  it('aguas abiertas pide vueltas y puntos de control crecientes', () => {
    const ow = { swimType: 'open_water', poolLength: '33' };
    expect(validateEventForm(form(ow)).checkpoints).toMatch(/al menos un punto/);
    expect(validateEventForm(form(ow)).poolLength).toBeUndefined();
    const bad = form({
      ...ow,
      checkpoints: [
        { key: 'a', name: 'Boya 1', distance: '400' },
        { key: 'b', name: 'Salida', distance: '300' },
      ],
    });
    expect(validateEventForm(bad).checkpoints).toMatch(/"Salida"/);
    const good = form({
      ...ow,
      checkpoints: [
        { key: 'a', name: 'Boya 1', distance: '300' },
        { key: 'b', name: 'Salida', distance: '750' },
      ],
    });
    expect(validateEventForm(good)).toEqual({});
    expect(validateEventForm({ ...good, openWaterLaps: '0' }).openWaterLaps).toBeDefined();
  });
  it('la cuenta regresiva es 3, 5 o 10', () => {
    expect(validateEventForm(form({ countdownSeconds: 7 })).countdownSeconds).toBeDefined();
  });
});

describe('toEventConfig', () => {
  it('piscina: carriles habilitados, sin puntos de control y hora de largada local', () => {
    const { event, race, checkpoints } = toEventConfig(
      form({ laneFrom: '2', laneTo: '7', startTime: '07:30', maxParticipants: '120' }),
      { eventId: 'e1', raceId: 'r1', newId: ids() },
    );
    expect(event).toEqual({
      id: 'e1',
      name: 'Departamental',
      date: '2026-12-20',
      location: '',
      isTest: false,
      maxParticipants: 120,
    });
    expect(race).toMatchObject({
      id: 'r1',
      eventId: 'e1',
      name: 'Sprint',
      swimDistance: 750,
      poolLength: 50,
      laneNumbers: [2, 3, 4, 5, 6, 7],
      openWaterLaps: null,
      scheduledStartAt: new Date(2026, 11, 20, 7, 30).getTime(),
    });
    expect(checkpoints).toEqual([]);
  });
  it('aguas abiertas: sin carriles; el último punto es la salida', () => {
    const { race, checkpoints } = toEventConfig(
      form({
        swimType: 'open_water',
        openWaterLaps: '2',
        checkpoints: [
          { key: 'a', id: 'c1', name: 'Boya roja', distance: '200' },
          { key: 'b', name: ' Salida ', distance: '375' },
        ],
      }),
      { eventId: 'e1', raceId: 'r1', newId: ids() },
    );
    expect(race).toMatchObject({ poolLength: null, laneNumbers: [], openWaterLaps: 2 });
    expect(race.scheduledStartAt).toBeNull();
    expect(checkpoints).toEqual([
      {
        id: 'c1',
        raceId: 'r1',
        position: 1,
        name: 'Boya roja',
        distanceFromStart: 200,
        isExit: false,
      },
      {
        id: 'id1',
        raceId: 'r1',
        position: 2,
        name: 'Salida',
        distanceFromStart: 375,
        isExit: true,
      },
    ]);
  });
});

describe('formFromConfig', () => {
  it('vuelve al formulario lo guardado', () => {
    const f = formFromConfig({
      event: {
        name: 'X',
        date: '2026-12-20',
        location: 'Sucre',
        isTest: true,
        maxParticipants: 50,
      },
      race: {
        modality: 'olympic',
        swimDistance: 1500,
        swimType: 'pool',
        poolLength: 50,
        laneNumbers: [2, 3, 4],
        maxPerLane: 4,
        scheduledStartAt: new Date(2026, 11, 20, 8, 5).getTime(),
        countdownSeconds: 10,
        minSplitSeconds: 25,
      },
      checkpoints: [],
    });
    expect(f).toMatchObject({
      name: 'X',
      location: 'Sucre',
      isTest: true,
      maxParticipants: '50',
      modality: 'olympic',
      swimDistance: '1500',
      laneFrom: '2',
      laneTo: '4',
      maxPerLane: '4',
      startTime: '08:05',
      countdownSeconds: 10,
      minSplitSeconds: '25',
    });
  });
});

describe('lanesBetween y moveItem', () => {
  it('lista los carriles', () => {
    expect(lanesBetween(2, 5)).toEqual([2, 3, 4, 5]);
    expect(lanesBetween(3, 2)).toEqual([]);
  });
  it('mueve un elemento sin salirse de la lista', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
  });
});
