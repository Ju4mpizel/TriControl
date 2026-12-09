import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import {
  assignToLane,
  moveToLane,
  unassignFromLane,
  useLaneAssignments,
} from '../../data/repo/lanes.js';
import { setCapColor, useRaceRegistrations } from '../../data/repo/registrations.js';
import { useProfileNames } from '../../data/repo/users.js';
import { useRaceStatus } from '../../data/repo/races.js';
import { laneBoard, matchesSwimmer } from '../../domain/laneBoard.js';
import { useSessionStore } from '../../app/useSessionStore.js';
import { useToastStore } from '../../app/useToastStore.js';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Screen from '../../components/ui/Screen.jsx';
import SearchField from '../../components/ui/SearchField.jsx';
import TopBar from '../../components/ui/TopBar.jsx';
import SwimmerRow from './SwimmerRow.jsx';
import { racePath } from '../events/racePaths.js';

const firstName = (name) => String(name ?? '').split(' ')[0];

/** Cambios de estado y de lugar en la lista: rápidos y sin saltos. */
const FADE = { duration: 0.2, ease: 'easeOut' };
const NO_NAMES = new Map();

/**
 * J5 · Mi carril: el juez elige carril, a quién cronometra (hasta `maxPerLane`) y el gorro de
 * cada uno. Todo se guarda al instante; cuando la natación ya largó, queda fijo.
 *
 * @param {object} props
 * @param {import('../../data/db.js').Race} props.race
 * @param {import('../../data/repo/users.js').Profile} props.user
 * @param {'judge' | 'head_judge'} props.role
 * @param {string} props.eyebrow
 * @param {{ label: string, onClick: () => void }} props.back
 * @param {boolean} props.showRaceName Con varias distancias, la lista dice de cuál es.
 * @param {React.ReactNode} props.tabBar
 */
export default function LanePage({ race, user, role, eyebrow, back, showRaceName, tabBar }) {
  const navigate = useNavigate();
  const raceId = race.id;
  const status = useRaceStatus(raceId);
  const assignments = useLaneAssignments(raceId);
  const regs = useRaceRegistrations(raceId);
  const names = useProfileNames((assignments ?? []).map((a) => a.judgeId)) ?? NO_NAMES;
  const chosenLane = useSessionStore((s) => s.laneChoice[raceId]);
  const chooseLane = useSessionStore((s) => s.chooseLane);
  const showToast = useToastStore((s) => s.showToast);
  const [query, setQuery] = useState('');
  const [openCap, setOpenCap] = useState(null);
  const [busy, setBusy] = useState(false);

  const board = useMemo(
    () =>
      laneBoard({
        assignments: assignments ?? [],
        judgeId: user.id,
        laneNumbers: race.laneNumbers,
        chosenLane,
      }),
    [assignments, user.id, race.laneNumbers, chosenLane],
  );

  // Solo la primera carga deja la pantalla vacía; los cambios en vivo se animan en su lugar.
  if (status === undefined || !assignments || !regs) return null;
  if (race.laneNumbers.length === 0) {
    return (
      <>
        <Screen>
          <TopBar back={back} eyebrow={eyebrow} title="Mi carril" />
          <EmptyState>Esta distancia todavía no tiene carriles habilitados.</EmptyState>
        </Screen>
        <div className="sticky bottom-0 z-20 bg-bg/95 backdrop-blur">{tabBar}</div>
      </>
    );
  }

  const locked = status !== 'idle';
  const { myLane, mine, owners, takenBy } = board;
  const count = mine.size;
  const full = count >= race.maxPerLane;

  /** Corre una acción del repo y avisa el error, si lo hay. */
  const run = async (action) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const pickLane = (lane) =>
    run(async () => {
      if (count > 0) await moveToLane({ raceId, judgeId: user.id, lane });
      chooseLane(raceId, lane);
      setOpenCap(null);
    });

  const toggle = (reg) =>
    run(async () => {
      if (mine.has(reg.id)) {
        await unassignFromLane({ raceId, registrationId: reg.id, judgeId: user.id });
        if (openCap === reg.id) setOpenCap(null);
      } else {
        await assignToLane({ raceId, lane: myLane, registrationId: reg.id, judgeId: user.id });
        chooseLane(raceId, myLane);
        setOpenCap(reg.id);
      }
    });

  const pickCap = (reg, color) =>
    run(async () => {
      await setCapColor(reg.id, color);
      setOpenCap(null);
    });

  const visible = regs.filter((r) => matchesSwimmer(r, query));
  // Una sola lista (primero los libres, después los de otros jueces) para que un nadador que
  // cambia de estado se mueva con `layout` en vez de desaparecer y volver a aparecer.
  const ordered = [
    ...visible.filter((r) => !takenBy.has(r.id)),
    ...visible.filter((r) => takenBy.has(r.id)),
  ];
  const goNext = () =>
    navigate(racePath(race.id, locked || role !== 'head_judge' ? 'cronometro' : 'largada'));

  return (
    <>
      <Screen>
        <TopBar
          back={locked ? undefined : back}
          eyebrow={eyebrow}
          title="Mi carril"
          subtitle={
            locked
              ? 'La natación ya largó: tu carril quedó fijo.'
              : `Elige a quién vas a cronometrar. Máximo ${race.maxPerLane}.`
          }
        />

        <div role="group" aria-label="Carril" className="flex gap-1.5">
          {race.laneNumbers.map((lane) => {
            const owner = owners.get(lane);
            const on = lane === myLane;
            const off = Boolean(owner) || (locked && !on);
            return (
              <motion.button
                key={lane}
                type="button"
                aria-pressed={on}
                aria-label={
                  owner
                    ? `Carril ${lane}, lo tiene ${names.get(owner) ?? 'otro juez'}`
                    : `Carril ${lane}`
                }
                title={owner ? `Lo tiene ${names.get(owner) ?? 'otro juez'}` : undefined}
                disabled={off}
                initial={false}
                animate={{ opacity: off && !on ? 0.4 : 1 }}
                transition={FADE}
                whileTap={off || on ? undefined : { scale: 0.97 }}
                onClick={() => !on && pickLane(lane)}
                className={`h-11 min-w-0 flex-1 rounded-[14px] border text-base font-semibold transition-colors duration-200 ${on ? 'border-acc bg-acc text-black' : 'border-line bg-surface text-ink'}`}
              >
                {lane}
              </motion.button>
            );
          })}
        </div>
        {myLane == null && (
          <p className="text-[13px] text-danger">Todos los carriles tienen juez.</p>
        )}

        <SearchField
          label="Buscar participante"
          placeholder="Dorsal o nombre"
          value={query}
          onChange={setQuery}
        />

        <div className="flex items-center justify-between text-[13px]">
          <span className="text-mut">Lista general{showRaceName ? ` · ${race.name}` : ''}</span>
          <span className="tnum font-semibold" aria-live="polite">
            {count}/{race.maxPerLane}
            {myLane != null ? ` en carril ${myLane}` : ''}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <AnimatePresence initial={false}>
            {ordered.map((reg) => {
              const t = takenBy.get(reg.id);
              const selected = mine.has(reg.id);
              return (
                <SwimmerRow
                  key={reg.id}
                  reg={reg}
                  selected={selected}
                  taken={
                    t
                      ? { lane: t.lane, judgeName: firstName(names.get(t.judgeId)) || 'Juez' }
                      : null
                  }
                  disabled={t ? true : busy || locked || myLane == null || (!selected && full)}
                  locked={locked}
                  paletteOpen={!t && openCap === reg.id}
                  onToggle={() => !t && toggle(reg)}
                  onTogglePalette={() => setOpenCap(openCap === reg.id ? null : reg.id)}
                  onPickCap={(color) => pickCap(reg, color)}
                />
              );
            })}
          </AnimatePresence>
          {visible.length === 0 && (
            <EmptyState>
              {regs.length === 0
                ? 'Esta distancia todavía no tiene nadadores inscritos.'
                : `Nadie coincide con “${query.trim()}”.`}
            </EmptyState>
          )}
        </div>
      </Screen>

      <div className="sticky bottom-0 z-20 flex flex-col gap-2 bg-bg/95 pt-2 backdrop-blur">
        <div className="px-4">
          <Button block disabled={!locked && count === 0} onClick={goNext}>
            {locked
              ? 'Volver al cronómetro'
              : `Confirmar carril ${myLane ?? ''} · ${count}/${race.maxPerLane}`}
          </Button>
        </div>
        {tabBar}
      </div>
    </>
  );
}
