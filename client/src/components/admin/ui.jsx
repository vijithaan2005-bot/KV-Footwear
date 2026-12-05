import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FiX } from 'react-icons/fi';

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-3xl font-bold">{title}</h1>{subtitle && <p className="mt-1 text-sm text-beige/70">{subtitle}</p>}</div>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/70" onClick={onClose} />
          <motion.div initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20 }} className={`glass-strong relative my-8 w-full rounded-3xl p-6 shadow-card ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
            <div className="mb-5 flex items-center justify-between gap-4"><h2 className="text-2xl font-bold">{title}</h2><button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10"><FiX /></button></div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger = false, busy = false, onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-beige/80">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button onClick={onClose} className="btn-ghost !py-2.5">Cancel</button>
        <button onClick={onConfirm} disabled={busy} className={`btn-primary !py-2.5 ${danger ? '!from-red-300 !via-red-400 !to-red-500 !shadow-none' : ''}`}>{busy ? 'Working…' : confirmLabel}</button>
      </div>
    </Modal>
  );
}

const PILL = {
  Pending: 'bg-amber-400/15 text-amber-300', Confirmed: 'bg-sky-400/15 text-sky-300', Processing: 'bg-indigo-400/15 text-indigo-300',
  Shipped: 'bg-violet-400/15 text-violet-300', Delivered: 'bg-emerald-400/15 text-emerald-300', Cancelled: 'bg-red-400/15 text-red-300',
  paid: 'bg-emerald-400/15 text-emerald-300', pending: 'bg-amber-400/15 text-amber-300', failed: 'bg-red-400/15 text-red-300', refunded: 'bg-slate-400/15 text-slate-300',
  active: 'bg-emerald-400/15 text-emerald-300', hidden: 'bg-white/10 text-beige/60', disabled: 'bg-red-400/15 text-red-300',
};
export const Pill = ({ children, kind }) => <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${PILL[kind ?? children] || 'bg-white/10 text-beige/80'}`}>{children}</span>;

export const TableCard = ({ children }) => <div className="glass overflow-x-auto rounded-3xl"><table className="w-full min-w-[720px] text-left text-sm">{children}</table></div>;
export const Th = ({ children, className = '' }) => <th className={`whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-beige/60 ${className}`}>{children}</th>;
export const Td = ({ children, className = '' }) => <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;

export function Empty({ text }) {
  return <div className="glass rounded-3xl p-12 text-center text-beige/70">{text}</div>;
}
export const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtDateTime = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
