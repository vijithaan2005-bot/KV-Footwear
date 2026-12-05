import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiArrowRight, FiChevronsDown } from 'react-icons/fi';
import { fadeUp, stagger, floatLoop } from '../../animations/variants';
import StageLane from './StageLane';

const Blob = ({ className, delay = 0 }) => (
  <motion.div aria-hidden className={`absolute rounded-full blur-3xl ${className}`} animate={{ y: [0, -30, 0], x: [0, 20, 0], scale: [1, 1.1, 1] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay }} />
);

/* Text lives in the left lane on desktop / bottom half on mobile; the 3D shoe owns the other lane. */
export default function Hero() {
  return (
    <section className="relative flex min-h-screen items-end overflow-hidden pb-16 pt-24 md:items-center md:pb-0">
      <StageLane variant={0} side="right" />
      <Blob className="-left-24 top-10 h-80 w-80 bg-caramel/25" />
      <Blob className="right-[-6rem] top-1/3 h-96 w-96 bg-gold/20" delay={2} />
      <Blob className="bottom-[-5rem] left-1/3 h-72 w-72 bg-mocha/40" delay={4} />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_45%,rgba(212,162,76,0.18),transparent_55%)]" />

      <motion.div variants={stagger} initial="hidden" animate="show" className="section relative z-20">
        <div className="max-w-xl text-lift">
          <motion.p variants={fadeUp} className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-gold">New Season · Premium Collection</motion.p>
          <motion.h1 variants={fadeUp} className="text-5xl font-extrabold leading-[1.05] sm:text-6xl lg:text-7xl"><span className="gold-text">STEP INTO</span><br />YOUR STYLE</motion.h1>
          <motion.p variants={fadeUp} className="mt-5 text-lg text-beige/85">Discover the Perfect Blend of Comfort, Fashion &amp; Confidence.</motion.p>
          <motion.p variants={fadeUp} className="mt-2 font-display text-xl italic text-caramel">Walk Bold. Walk Different. Walk with KV.</motion.p>
          <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-4">
            <Link to="/men" className="btn-primary">Shop Men <FiArrowRight /></Link>
            <Link to="/women" className="btn-ghost">Shop Women <FiArrowRight /></Link>
          </motion.div>
        </div>
      </motion.div>

      <motion.a href="#story" aria-label="Scroll down" animate={floatLoop(8, 2)} className="absolute bottom-6 left-1/2 z-20 hidden -translate-x-1/2 text-gold md:block"><FiChevronsDown size={28} /></motion.a>
    </section>
  );
}
