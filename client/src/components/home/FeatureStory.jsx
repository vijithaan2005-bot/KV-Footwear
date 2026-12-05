import { motion } from 'framer-motion';
import { FiAward, FiTruck, FiWind } from 'react-icons/fi';
import { fadeUp, stagger } from '../../animations/variants';
import StageLane from './StageLane';

const FEATURES = [
  { Icon: FiWind, title: 'Cloud-soft comfort', text: 'Cushioned insoles and breathable linings built for all-day wear.' },
  { Icon: FiAward, title: 'Premium craftsmanship', text: 'Full-grain leathers and durable soles, finished by hand.' },
  { Icon: FiTruck, title: 'Free delivery over ₹1,999', text: 'Fast, tracked shipping across India.' },
];

/* The shoe docks in the LEFT lane here, so the copy sits in the right lane (bottom half on mobile). */
export default function FeatureStory() {
  return (
    <section id="story" className="relative z-20 flex min-h-screen items-end pb-16 pt-[46vh] md:items-center md:pb-0 md:pt-0">
      <StageLane variant={2} side="left" />
      <div className="section">
        <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }} className="text-lift md:ml-auto md:w-1/2 md:pl-8">
          <motion.p variants={fadeUp} className="text-sm font-semibold uppercase tracking-[0.3em] text-caramel">Crafted to move with you</motion.p>
          <motion.h2 variants={fadeUp} className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">Where <span className="gold-text">luxury</span> meets everyday comfort</motion.h2>
          <div className="mt-8 space-y-4">
            {FEATURES.map(({ Icon, title, text }) => (
              <motion.div key={title} variants={fadeUp} whileHover={{ x: 8 }} className="glass flex items-start gap-4 rounded-2xl p-5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gold/15 text-xl text-gold"><Icon /></span>
                <div><h3 className="text-lg font-semibold">{title}</h3><p className="mt-1 text-sm text-beige/70">{text}</p></div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
