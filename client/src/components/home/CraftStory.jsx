import { motion } from 'framer-motion';
import ParallaxWord from '../ui/ParallaxWord';
import { fadeUp, stagger } from '../../animations/variants';
import StageLane from './StageLane';

const STEPS = [
  ['01', 'Premium upper', 'Full-grain leather and breathable mesh, selected and cut with care.'],
  ['02', 'Cushioned midsole', 'Responsive foam that returns energy with every step.'],
  ['03', 'Grip outsole', 'Durable rubber tread for confident traction on any surface.'],
  ['04', 'Hand finishing', 'Every pair is inspected and polished before it leaves us.'],
];

/* Shoe docks in the RIGHT lane; copy stays on the left (bottom half on mobile). */
export default function CraftStory() {
  return (
    <section className="relative z-20 flex min-h-screen items-end overflow-hidden pb-16 pt-[46vh] md:items-center md:pb-0 md:pt-0">
      <StageLane variant={1} side="right" />
      <ParallaxWord className="top-10">CRAFT</ParallaxWord>
      <div className="section relative">
        <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.25 }} className="text-lift md:w-1/2 md:pr-8">
          <motion.p variants={fadeUp} className="text-sm font-semibold uppercase tracking-[0.3em] text-caramel">Built layer by layer</motion.p>
          <motion.h2 variants={fadeUp} className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">Detail you can <span className="gold-text">feel</span></motion.h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {STEPS.map(([n, t, d]) => (
              <motion.div key={n} variants={fadeUp} whileHover={{ y: -6, rotateX: 6, rotateY: -6 }} style={{ transformPerspective: 800 }} className="glass rounded-2xl p-5">
                <span className="font-display text-3xl font-bold gold-text">{n}</span>
                <h3 className="mt-1 text-lg font-semibold">{t}</h3><p className="mt-1 text-sm text-beige/70">{d}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
