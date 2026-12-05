import { useEffect } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Navbar from './Navbar';
import Footer from './Footer';
import CrystalBackground from './CrystalBackground';

export default function Layout() {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);

  // Home has its own full crystal world; every other page gets the lightweight crystal particles (richer on About).
  const showDust = pathname !== '/';
  return (
    <div className="flex min-h-screen flex-col">
      {showDust && <CrystalBackground density={pathname === '/about' ? 'rich' : 'subtle'} />}
      <Navbar />
      {/* Navbar/Footer stay mounted; only the page swaps. The wrapper has no transform, so the home page's fixed 3D canvas stays pinned. */}
      <main className="relative z-10 flex-1">
        <AnimatePresence mode="wait" initial={false}><div key={pathname}>{outlet}</div></AnimatePresence>
      </main>
      <Footer />
    </div>
  );
}
