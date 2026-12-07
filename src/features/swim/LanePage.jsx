import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'motion/react';
import {
  assignToLane,
  moveToLane,
  unassignFromLane,
  useLaneAssignments,
} from '../../data/repo/lanes.js';
import { setCapColor, useWaveRegistrations } from '../../data/repo/registrations.js';
import { useUsers } from '../../data/repo/users.js';
import { useRaceStart, useWaveStatus } from '../../data/repo/waves.js';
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

/**
 * J5 · Mi carril: el juez elige carril, a quién cronometra (hasta `maxPerLane`) y el gorro de
 * cada uno. Todo se guarda al instante; cuando la natación ya largó, queda fijo.
 *
 * @param {object} props
 * @param {import('../../data/db.js').Race} props.race
 * @param {import('../../data/db.js').User} props.user
 * @param {'judge' | 'head_judge'} props.role
 * @param {string} props.eyebrow
 * @param {{ label: string, onClick: () => void }} props.back
 * @param {boolean} props.showRaceName Con varias distancias, la lista dice de cuál es.
 * @param {React.ReactNode} props.tabBar
 */
export default function LanePage({ race, user, role, eyebrow, back, showRaceName, tabBar }) {
  const navigate = useNavigate();
  const start = useRaceStart(race.id);
  const waveId = start?.id;
  const status = useWaveStatus(waveId);
  const assignments = useLaneAssignments(waveId);
  const regs = useWaveRegistrations(waveId);
  const users = useUsers();
  const chosenLane = useSessionStore((s) => (waveId ? s.laneChoice[waveId] : undefined));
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
        lanes: race.lanes,
        chosenLane,
      }),
    [assignments, user.id, race.lanes, chosenLane],
  );
  const names = useMemo(() => new Map((users ?? []).map((u) => [u.id, u.name])), [users]);

  if (start === undefined || status === undefined || !assignments || !regs || !users) return null;
  if (!start) {
    return (
      <>
        <Screen>
          <TopBar back={back} eyebrow={eyebrow} title="Mi carril" />
          <EmptyState>Esta distancia todavía no tiene largada.</EmptyState>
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
      if (count > 0) await moveToLane({ waveId, judgeId: user.id, lane });
      chooseLane(waveId, lane);
      setOpenCap(null);
    });

  const toggle = (reg) =>
    run(async () => {
      if (mine.has(reg.id)) {
        await unassignFromLane({ waveId, registrationId: reg.id, judgeId: user.id });
        if (openCap === reg.id) setOpenCap(null);
      } else {
        await assignToLane({ waveId, lane: myLane, registrationId: reg.id, judgeId: user.id });
        chooseLane(waveId, myLane);
        setOpenCap(reg.id);
      }
    });

  const pickCap = (reg, color) =>
    run(async () => {
      await setCapColor(reg.id, color);
      setOpenCap(null);
    });

  const visible = regs.filter((r) => matchesSwimmer(r, query));
  const free = visible.filter((r) => !takenBy.has(r.id));
  const taken = visible.filter((r) => takenBy.has(r.id));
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
          {Array.from({ length: race.lanes }, (_, i) => i + 1).map((lane) => {
            const owner = owners.get(lane);
            const on = lane === myLane;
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
                disabled={Boolean(owner) || (locked && !on)}
                whileTap={owner || on || locked ? undefined : { scale: 0.97 }}
                onClick={() => !on && pickLane(lane)}
                className={`h-11 min-w-0 flex-1 rounded-[14px] border text-base font-semibold disabled:opacity-40 ${on ? 'border-acc bg-acc text-black disabled:opacity-100' : 'border-line bg-surface text-ink'}`}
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
          {free.map((reg) => {
            const selected = mine.has(reg.id);
            return (
              <SwimmerRow
                key={reg.id}
                reg={reg}
                selected={selected}
                taken={null}
                disabled={busy || locked || myLane == null || (!selected && full)}
                locked={locked}
                paletteOpen={openCap === reg.id}
                onToggle={() => toggle(reg)}
                onTogglePalette={() => setOpenCap(openCap === reg.id ? null : reg.id)}
                onPickCap={(color) => pickCap(reg, color)}
              />
            );
          })}
          {taken.map((reg) => {
            const t = takenBy.get(reg.id);
            return (
              <SwimmerRow
                key={reg.id}
                reg={reg}
                selected={false}
                taken={{ lane: t.lane, judgeName: firstName(names.get(t.judgeId)) || 'Juez' }}
                disabled
                locked={locked}
                paletteOpen={false}
                onToggle={() => {}}
                onTogglePalette={() => {}}
                onPickCap={() => {}}
              />
            );
          })}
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
