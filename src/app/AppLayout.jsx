import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { motion } from 'motion/react';
import { useUiStore } from './useUiStore.js';
import { useToastStore } from './useToastStore.js';
import Toast from '../components/ui/Toast.jsx';
import { onLiveError } from '../data/repo/live.js';
import { toRepoError } from '../data/repo/records.js';

export default function AppLayout() {
  const phase = useUiStore((s) => s.phase);
  const { pathname } = useLocation();
  const toast = useToastStore((s) => s.toast);
  const clearToast = useToastStore((s) => s.clearToast);
  const showToast = useToastStore((s) => s.showToast);

  // Si una consulta a la base falla (por ejemplo, sin señal), se avisa con un toast.
  useEffect(() => {
    onLiveError((err) => {
      console.error(err);
      showToast(toRepoError(err).message);
    });
  }, [showToast]);

  useEffect(() => {
    const root = document.documentElement;
    if (phase) root.dataset.phase = phase;
    else delete root.dataset.phase;
  }, [phase]);

  return (
    <div className="relative mx-auto flex min-h-dvh max-w-[480px] flex-col overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-[-96px] right-[-96px] z-0 size-80 rounded-full opacity-[0.14]"
        style={{ background: 'radial-gradient(circle, var(--acc), transparent 65%)' }}
      />
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="relative z-10 flex flex-1 flex-col"
      >
        <Outlet />
      </motion.div>
      <Toast toast={toast} onDone={clearToast} />
    </div>
  );
}
