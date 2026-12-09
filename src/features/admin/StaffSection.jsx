import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { UserPlus, X } from 'lucide-react';
import { addStaffByEmail, removeStaff, useEventStaff } from '../../data/repo/admin.js';
import { toRepoError } from '../../data/repo/records.js';
import { useToastStore } from '../../app/useToastStore.js';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import Tag from '../../components/ui/Tag.jsx';
import TextField from '../../components/ui/TextField.jsx';
import { ROLE_LABELS } from '../events/roles.js';

const ROLES = [
  { value: 'judge', label: 'Juez' },
  { value: 'head_judge', label: 'Juez principal' },
];

/**
 * A5 mínimo · Jueces del evento: la lista y "Agregar" por correo como juez o juez principal.
 * @param {{ eventId: string }} props
 */
export default function StaffSection({ eventId }) {
  const staff = useEventStaff(eventId);
  const showToast = useToastStore((s) => s.showToast);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState(/** @type {'judge' | 'head_judge'} */ ('judge'));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Escribe el correo de su cuenta.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const name = await addStaffByEmail(eventId, email, role);
      showToast(`${name} es ${ROLE_LABELS[role].toLowerCase()} del evento.`);
      setEmail('');
    } catch (err) {
      setError(toRepoError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (member) => {
    try {
      await removeStaff(member.id);
      showToast(`${member.profile?.name || 'La cuenta'} ya no es parte del evento.`);
    } catch (err) {
      showToast(toRepoError(err).message);
    }
  };

  return (
    <section aria-label="Jueces" className="flex flex-col gap-2.5">
      <h2 className="mt-1.5 text-[13px] font-semibold text-mut">Jueces</h2>
      <div className="flex flex-col gap-1.5">
        <AnimatePresence initial={false}>
          {(staff ?? []).map((m) => (
            <motion.div
              key={m.id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex min-h-[52px] items-center gap-3 rounded-2xl border border-line bg-surface py-1.5 pr-1.5 pl-3.5 text-sm"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate">{m.profile?.name || 'Sin nombre'}</span>
                <span className="block truncate text-xs text-mut">{m.profile?.email}</span>
              </span>
              <Tag variant={m.role === 'head_judge' ? 'solid' : 'outline'}>
                {ROLE_LABELS[m.role]}
              </Tag>
              <motion.button
                type="button"
                aria-label={`Quitar a ${m.profile?.name || 'esta cuenta'}`}
                whileTap={{ scale: 0.97 }}
                onClick={() => remove(m)}
                className="flex size-11 flex-none items-center justify-center rounded-xl text-mut"
              >
                <X size={18} aria-hidden="true" />
              </motion.button>
            </motion.div>
          ))}
        </AnimatePresence>
        {staff && staff.length === 0 && <EmptyState>Todavía no hay jueces asignados.</EmptyState>}
      </div>

      <form
        onSubmit={add}
        noValidate
        className="flex flex-col gap-2.5 rounded-[20px] border border-dashed border-line p-3"
      >
        <TextField
          label="Correo de la cuenta"
          type="email"
          inputMode="email"
          autoComplete="off"
          placeholder="juez@correo.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError('');
          }}
          error={error}
        />
        <Segmented label="Rol" options={ROLES} value={role} onChange={setRole} />
        <Button type="submit" variant="white" size="md" block disabled={busy}>
          <UserPlus size={16} aria-hidden="true" />
          {busy ? 'Agregando…' : 'Agregar al evento'}
        </Button>
      </form>
    </section>
  );
}
