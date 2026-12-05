import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiChevronDown, FiHeart, FiLogOut, FiMenu, FiShoppingBag, FiUser, FiX } from 'react-icons/fi';
import Logo from '../ui/Logo';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';

const linkCls = ({ isActive }) => `relative px-1 py-2 text-sm font-medium transition hover:text-gold ${isActive ? 'text-gold' : 'text-cream/90'}`;

function CountBadge({ n }) {
  return (
    <AnimatePresence>
      {n > 0 && (
        <motion.span key={n} initial={{ scale: 0.3 }} animate={{ scale: [1.5, 1] }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}
          className="absolute -right-2 -top-2 grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-choc-900">
          {n}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const catRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { count: cartCount } = useCart();
  const { count: wishCount } = useWishlist();

  useEffect(() => { setOpen(false); setCatOpen(false); }, [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    const close = (e) => { if (catRef.current && !catRef.current.contains(e.target)) setCatOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const doLogout = async () => { await logout(); navigate('/'); };

  const IconLink = ({ to, label, count, children }) => (
    <Link to={to} aria-label={label} className="relative grid h-10 w-10 place-items-center rounded-full text-cream transition hover:bg-white/10 hover:text-gold">
      <motion.span whileTap={{ scale: 0.85 }} whileHover={{ rotate: [0, -10, 10, 0] }} transition={{ duration: 0.4 }}>{children}</motion.span>
      <CountBadge n={count} />
    </Link>
  );

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? 'glass-strong shadow-card' : 'bg-transparent'}`}>
      <nav className="section flex h-[72px] items-center justify-between gap-4" aria-label="Main">
        <Logo />

        <div className="hidden items-center gap-7 lg:flex">
          <NavLink to="/" end className={linkCls}>Home</NavLink>
          <NavLink to="/about" className={linkCls}>About</NavLink>

          <div ref={catRef} className="relative" onMouseEnter={() => setCatOpen(true)} onMouseLeave={() => setCatOpen(false)}>
            <button onClick={() => setCatOpen((v) => !v)} aria-expanded={catOpen} className={`flex items-center gap-1 text-sm font-medium transition hover:text-gold ${/^\/(men|women)/.test(location.pathname) ? 'text-gold' : 'text-cream/90'}`}>
              Categories <FiChevronDown className={`transition ${catOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {catOpen && (
                <motion.div initial={{ opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.96 }} transition={{ duration: 0.18 }}
                  className="absolute left-1/2 top-full w-44 -translate-x-1/2 pt-3">
                  <div className="glass-strong overflow-hidden rounded-2xl p-2 shadow-card">
                    <Link to="/men" className="block rounded-xl px-4 py-2.5 text-sm transition hover:bg-gold hover:text-choc-900">Men</Link>
                    <Link to="/women" className="block rounded-xl px-4 py-2.5 text-sm transition hover:bg-gold hover:text-choc-900">Women</Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <NavLink to="/wishlist" className={linkCls}>Wishlist</NavLink>
          <NavLink to="/cart" className={linkCls}>Cart</NavLink>
          <NavLink to="/orders" className={linkCls}>Orders</NavLink>
          <NavLink to="/contact" className={linkCls}>Contact</NavLink>
        </div>

        <div className="flex items-center gap-1">
          <IconLink to="/wishlist" label={`Wishlist, ${wishCount} items`} count={wishCount}><FiHeart size={20} /></IconLink>
          <IconLink to="/cart" label={`Cart, ${cartCount} items`} count={cartCount}><FiShoppingBag size={20} /></IconLink>

          {user ? (
            <div className="ml-2 hidden items-center gap-2 lg:flex">
              <span className="flex items-center gap-2 rounded-full bg-white/5 py-1.5 pl-2 pr-4 text-sm"><span className="grid h-7 w-7 place-items-center rounded-full bg-gold font-bold text-choc-900">{user.name[0].toUpperCase()}</span>{user.name.split(' ')[0]}</span>
              <button onClick={doLogout} aria-label="Log out" className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-white/10 hover:text-gold"><FiLogOut /></button>
            </div>
          ) : (
            <Link to="/login" className="btn-primary ml-2 hidden !px-5 !py-2 text-sm lg:inline-flex"><FiUser /> Login</Link>
          )}

          <button onClick={() => setOpen((v) => !v)} aria-label="Toggle menu" aria-expanded={open} className="ml-1 grid h-10 w-10 place-items-center rounded-full hover:bg-white/10 lg:hidden">
            {open ? <FiX size={22} /> : <FiMenu size={22} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="glass-strong overflow-hidden lg:hidden">
            <div className="section flex flex-col gap-1 py-4">
              {[['/', 'Home'], ['/about', 'About'], ['/men', 'Men'], ['/women', 'Women'], ['/wishlist', 'Wishlist'], ['/cart', 'Cart'], ['/orders', 'Orders'], ['/contact', 'Contact']].map(([to, label]) => (
                <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `rounded-xl px-4 py-3 font-medium ${isActive ? 'bg-gold text-choc-900' : 'hover:bg-white/10'}`}>{label}</NavLink>
              ))}
              {user ? (
                <button onClick={doLogout} className="btn-ghost mt-2"><FiLogOut /> Log out ({user.name.split(' ')[0]})</button>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2"><Link to="/login" className="btn-primary">Login</Link><Link to="/register" className="btn-ghost">Sign up</Link></div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
