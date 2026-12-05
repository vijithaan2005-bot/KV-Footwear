import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiBox, FiExternalLink, FiGrid, FiLayers, FiLogOut, FiMail, FiMenu, FiShoppingBag, FiTag, FiUsers, FiX } from 'react-icons/fi';
import Logo from '../ui/Logo';
import Spinner from '../ui/Spinner';
import CrystalBackground from '../layout/CrystalBackground';
import { useAuth } from '../../context/AuthContext';

const NAV = [
  ['/admin', 'Dashboard', FiGrid, true], ['/admin/products', 'Products', FiBox], ['/admin/categories', 'Categories', FiTag],
  ['/admin/inventory', 'Inventory', FiLayers], ['/admin/orders', 'Orders', FiShoppingBag], ['/admin/customers', 'Customers', FiUsers], ['/admin/messages', 'Messages', FiMail],
];

function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col p-5">
      <Logo />
      <p className="mb-2 mt-8 px-3 text-[11px] uppercase tracking-[0.25em] text-beige/50">Admin</p>
      <nav className="flex-1 space-y-1" aria-label="Admin">
        {NAV.map(([to, label, Icon, end]) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-gold text-choc-900 shadow-glow' : 'text-cream/85 hover:bg-white/10'}`}>
            <Icon size={17} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-6 space-y-2 border-t border-white/10 pt-5">
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-beige/70 hover:bg-white/10 hover:text-gold"><FiExternalLink /> View store</a>
        <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-gold font-bold text-choc-900">{user.name[0].toUpperCase()}</span>
          <div className="min-w-0 flex-1 text-xs"><p className="truncate font-semibold">{user.name}</p><p className="truncate text-beige/60">{user.email}</p></div>
          <button onClick={async () => { await logout(); navigate('/admin/login'); }} aria-label="Log out" className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10 hover:text-gold"><FiLogOut /></button>
        </div>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo({ top: 0 }); }, [pathname]);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <CrystalBackground density="calm" />
      <aside className="glass-strong sticky top-0 z-10 hidden h-screen lg:block"><Sidebar /></aside>

      <header className="glass-strong sticky top-0 z-40 flex h-14 items-center justify-between px-4 lg:hidden">
        <span className="font-display text-lg font-bold gold-text">KV Admin</span>
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10"><FiMenu size={22} /></button>
      </header>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
            <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'tween', duration: 0.25 }} className="glass-strong absolute inset-y-0 left-0 w-72">
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full hover:bg-white/10"><FiX /></button>
              <Sidebar onNavigate={() => setOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <main className="relative z-10 min-w-0 p-4 sm:p-6 lg:p-8"><Suspense fallback={<Spinner />}><Outlet /></Suspense></main>
    </div>
  );
}
