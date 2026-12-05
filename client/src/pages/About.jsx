import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { IMAGES } from '../assets/images';
import { floatLoop } from '../animations/variants';
import useDocumentTitle from '../hooks/useDocumentTitle';

const HEADING = "More Than Footwear. It's Your Identity.";
const TEXT = 'At KV Footwear, we believe every step tells a story. Our mission is to bring together comfort, quality, and modern fashion to make every step memorable.';

// CSS-3D backdrop: slowly rotating glass slabs in perspective (cheap, no extra WebGL context)
function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ perspective: 1000 }}>
      {[
        { c: 'left-[5%] top-[10%] h-56 w-56', d: 22 }, { c: 'right-[8%] top-[25%] h-72 w-72', d: 30 }, { c: 'left-[35%] bottom-[5%] h-48 w-48', d: 26 },
      ].map((s, i) => (
        <motion.div key={i} className={`absolute rounded-[2.5rem] border border-gold/20 bg-gradient-to-br from-gold/15 to-caramel/5 ${s.c}`}
          animate={{ rotateY: 360, rotateX: [10, -10, 10] }} transition={{ duration: s.d, repeat: Infinity, ease: 'linear' }} style={{ transformStyle: 'preserve-3d' }} />
      ))}
    </div>
  );
}

export default function About() {
  useDocumentTitle('About');
  return (
    <div className="relative">
      <Backdrop />
      <section className="section relative z-10 grid items-center gap-12 py-20 lg:grid-cols-2">
        <div>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm font-semibold uppercase tracking-[0.3em] text-caramel">About KV Footwear</motion.p>
          <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-6xl" aria-label={HEADING}>
            {HEADING.split(' ').map((w, i) => (
              <motion.span key={i} aria-hidden initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i, duration: 0.6 }} className={`mr-3 inline-block ${i > 2 && i < 5 ? 'gold-text' : ''}`}>{w}</motion.span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="mt-6 max-w-xl text-lg leading-relaxed text-beige/80">{TEXT}</motion.p>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="mt-8 flex flex-wrap gap-4">
            <Link to="/men" className="btn-primary">Shop Men</Link><Link to="/women" className="btn-ghost">Shop Women</Link>
          </motion.div>
        </div>

        <div className="relative grid grid-cols-2 gap-4" style={{ perspective: 1200 }}>
          {IMAGES.about.map((src, i) => (
            <motion.img key={i} src={src} alt="" loading="lazy" animate={floatLoop(10 + i * 3, 5 + i)} whileHover={{ rotateY: 12, rotateX: -6, scale: 1.04 }}
              className={`rounded-3xl object-cover shadow-card ${i === 0 ? 'col-span-2 h-64 w-full' : 'h-52 w-full'}`} />
          ))}
        </div>
      </section>

      <section className="section relative z-10 grid gap-6 pb-10 sm:grid-cols-3">
        {[['Comfort', 'Cushioned, breathable and made for all-day wear.'], ['Quality', 'Premium materials and careful finishing in every pair.'], ['Fashion', 'Modern silhouettes that move from work to weekend.']].map(([t, d], i) => (
          <motion.div key={t} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12 }} whileHover={{ y: -8 }} className="glass rounded-3xl p-8">
            <h3 className="text-2xl font-bold gold-text">{t}</h3><p className="mt-2 text-beige/75">{d}</p>
          </motion.div>
        ))}
      </section>
    </div>
  );
}
