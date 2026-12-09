/**
 * Formulario de configuración del evento (SPEC A2): evento + cuadro de natación.
 * Lógica pura: el formulario guarda textos (lo que escribe el developer) y aquí se validan y
 * se convierten en el evento, la distancia y sus puntos de control.
 *
 * @typedef {{ key: string, id?: string, name: string, distance: string }} CheckpointDraft
 * @typedef {{
 *   name: string, date: string, location: string, maxParticipants: string, isTest: boolean,
 *   modality: string, swimDistance: string, bikeDistance: string, runDistance: string,
 *   swimType: 'pool' | 'open_water', poolLength: string, laneFrom: string, laneTo: string,
 *   maxPerLane: string, openWaterLaps: string, checkpoints: CheckpointDraft[],
 *   startTime: string, countdownSeconds: 3 | 5 | 10, minSplitSeconds: string,
 * }} EventForm
 * @typedef {Partial<Record<string, string>>} FormErrors Mensaje por campo.
 */

import { checkDistance } from './validation.js';
import { defaultDistances, getModality } from './modalities.js';

export const COUNTDOWNS = /** @type {const} */ ([3, 5, 10]);

const text = (n) => (n == null ? '' : String(n));
const int = (s) => (/^\s*\d+\s*$/.test(s ?? '') ? Number(s) : null);
const pad = (n) => String(n).padStart(2, '0');

/**
 * Formulario vacío para un evento nuevo (Sprint en piscina de 50 m, carriles 1 a 6).
 * @param {string} today `YYYY-MM-DD`
 * @returns {EventForm}
 */
export function emptyEventForm(today) {
  const d = defaultDistances('sprint');
  return {
    name: '',
    date: today,
    location: '',
    maxParticipants: '',
    isTest: false,
    modality: 'sprint',
    swimDistance: text(d.swimDistance),
    bikeDistance: text(d.bikeDistance),
    runDistance: text(d.runDistance),
    swimType: 'pool',
    poolLength: '50',
    laneFrom: '1',
    laneTo: '6',
    maxPerLane: '5',
    openWaterLaps: '1',
    checkpoints: [],
    startTime: '',
    countdownSeconds: 5,
    minSplitSeconds: '20',
  };
}

/**
 * Formulario con lo que ya está guardado.
 * @param {{ event: object, race: object | null, checkpoints: object[] }} config
 * @returns {EventForm}
 */
export function formFromConfig({ event, race, checkpoints }) {
  const base = emptyEventForm(event.date);
  const lanes = race?.laneNumbers ?? [];
  const start = race?.scheduledStartAt != null ? new Date(race.scheduledStartAt) : null;
  return {
    ...base,
    name: event.name ?? '',
    location: event.location ?? '',
    maxParticipants: text(event.maxParticipants),
    isTest: Boolean(event.isTest),
    ...(race && {
      modality: race.modality ?? 'custom',
      swimDistance: text(race.swimDistance),
      bikeDistance: text(race.bikeDistance),
      runDistance: text(race.runDistance),
      swimType: race.swimType ?? 'pool',
      poolLength: text(race.poolLength ?? 50),
      laneFrom: text(lanes.length ? Math.min(...lanes) : 1),
      laneTo: text(lanes.length ? Math.max(...lanes) : 6),
      maxPerLane: text(race.maxPerLane ?? 5),
      openWaterLaps: text(race.openWaterLaps ?? 1),
      startTime: start ? `${pad(start.getHours())}:${pad(start.getMinutes())}` : '',
      countdownSeconds: race.countdownSeconds ?? 5,
      minSplitSeconds: text(race.minSplitSeconds ?? 20),
    }),
    checkpoints: [...checkpoints]
      .sort((a, b) => a.position - b.position)
      .map((c) => ({ key: c.id, id: c.id, name: c.name, distance: text(c.distanceFromStart) })),
  };
}

/**
 * Carriles habilitados, de uno a otro (ambos incluidos).
 * @param {number} from
 * @param {number} to
 */
export const lanesBetween = (from, to) =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/**
 * Texto en vivo bajo el largo de piscina: "750 m = 15 largos" o el error.
 * @param {Pick<EventForm, 'swimDistance' | 'poolLength'>} form
 * @returns {{ ok: boolean, text: string }}
 */
export function poolSummary({ swimDistance, poolLength }) {
  const distance = int(swimDistance);
  const pool = int(poolLength);
  if (!distance || !pool) return { ok: false, text: '' };
  const check = checkDistance(distance, pool);
  if (!check.ok) return { ok: false, text: check.message };
  return {
    ok: true,
    text: `${distance} m = ${check.lengths} ${check.lengths === 1 ? 'largo' : 'largos'}`,
  };
}

/**
 * Valida el formulario. Sin errores devuelve `{}`.
 * @param {EventForm} form
 * @returns {FormErrors}
 */
export function validateEventForm(form) {
  /** @type {FormErrors} */
  const e = {};
  if (!form.name.trim()) e.name = 'Falta el nombre.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) e.date = 'Falta la fecha.';
  if (form.maxParticipants.trim() && !(int(form.maxParticipants) > 0)) {
    e.maxParticipants = 'Escribe un número mayor que 0, o déjalo vacío.';
  }
  for (const key of ['bikeDistance', 'runDistance']) {
    if (form[key].trim() && !(int(form[key]) > 0)) e[key] = 'Escribe los metros.';
  }

  const distance = int(form.swimDistance);
  if (!(distance > 0)) e.swimDistance = 'Escribe la distancia en metros.';

  if (form.swimType === 'pool') {
    const pool = int(form.poolLength);
    if (!(pool > 0)) e.poolLength = 'Escribe el largo de la piscina.';
    else if (distance > 0) {
      const check = checkDistance(distance, pool);
      if (!check.ok) e.poolLength = check.message;
    }
    const from = int(form.laneFrom);
    const to = int(form.laneTo);
    if (!(from > 0) || !(to > 0)) e.lanes = 'Escribe los carriles, por ejemplo del 2 al 7.';
    else if (from > to) e.lanes = 'El primer carril no puede ser mayor que el último.';
    else if (to - from >= 20) e.lanes = 'Son demasiados carriles.';
    if (!(int(form.maxPerLane) > 0)) e.maxPerLane = 'Escribe cuántos nadadores por carril.';
  } else {
    if (!(int(form.openWaterLaps) > 0)) e.openWaterLaps = 'Escribe cuántas vueltas.';
    if (form.checkpoints.length === 0) {
      e.checkpoints = 'Agrega al menos un punto de control: el último es la salida del agua.';
    } else {
      let previous = 0;
      for (const [i, c] of form.checkpoints.entries()) {
        const meters = int(c.distance);
        if (!c.name.trim()) {
          e.checkpoints = `Falta el nombre del punto ${i + 1}.`;
          break;
        }
        if (!(meters > previous)) {
          e.checkpoints = `"${c.name.trim()}": los metros deben ser mayores que los del punto anterior.`;
          break;
        }
        previous = meters;
      }
    }
  }

  if (form.startTime && !/^\d{2}:\d{2}$/.test(form.startTime)) e.startTime = 'Hora no válida.';
  if (!COUNTDOWNS.includes(form.countdownSeconds)) e.countdownSeconds = 'Elige 3, 5 o 10 s.';
  if (int(form.minSplitSeconds) == null) e.minSplitSeconds = 'Escribe los segundos (0 o más).';
  return e;
}

/**
 * Convierte el formulario (ya validado) en el evento, su distancia y sus puntos de control.
 * Los puntos de control se numeran en orden y el último es la salida del agua.
 *
 * @param {EventForm} form
 * @param {{ eventId: string, raceId: string, newId: () => string }} ids
 */
export function toEventConfig(form, { eventId, raceId, newId }) {
  const pool = form.swimType === 'pool';
  const [h, m] = form.startTime ? form.startTime.split(':').map(Number) : [];
  const [y, mo, d] = form.date.split('-').map(Number);
  const event = {
    id: eventId,
    name: form.name.trim(),
    date: form.date,
    location: form.location.trim(),
    isTest: form.isTest,
    maxParticipants: int(form.maxParticipants),
  };
  const race = {
    id: raceId,
    eventId,
    name: getModality(form.modality)?.label ?? 'Distancia',
    modality: form.modality,
    swimDistance: int(form.swimDistance),
    bikeDistance: int(form.bikeDistance),
    runDistance: int(form.runDistance),
    swimType: form.swimType,
    poolLength: pool ? int(form.poolLength) : null,
    laneNumbers: pool ? lanesBetween(int(form.laneFrom), int(form.laneTo)) : [],
    maxPerLane: pool ? int(form.maxPerLane) : 5,
    openWaterLaps: pool ? null : int(form.openWaterLaps),
    minSplitSeconds: int(form.minSplitSeconds),
    scheduledStartAt: form.startTime ? new Date(y, mo - 1, d, h, m).getTime() : null,
    countdownSeconds: form.countdownSeconds,
  };
  const checkpoints = pool
    ? []
    : form.checkpoints.map((c, i, all) => ({
        id: c.id ?? newId(),
        raceId,
        position: i + 1,
        name: c.name.trim(),
        distanceFromStart: int(c.distance),
        isExit: i === all.length - 1,
      }));
  return { event, race, checkpoints };
}

/**
 * Mueve un elemento de una lista (para ordenar los puntos de control).
 * @template T
 * @param {T[]} list
 * @param {number} index
 * @param {-1 | 1} delta
 * @returns {T[]}
 */
export function moveItem(list, index, delta) {
  const to = index + delta;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}
