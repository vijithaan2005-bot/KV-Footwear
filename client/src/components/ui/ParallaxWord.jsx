import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

/** Huge outlined word that drifts at a different speed to the page, adding depth behind a section. */
export default function ParallaxWord({ children, className = '', from = '40%', to = '-40%' }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [from, to]);
  return (
    <div ref={ref} aria-hidden className={`pointer-events-none absolute inset-x-0 overflow-hidden ${className}`}>
      <motion.span style={{ y, WebkitTextStroke: '1.5px rgba(212,162,76,0.22)' }} className="block select-none whitespace-nowrap text-center font-display text-[22vw] font-extrabold leading-none text-transparent">{children}</motion.span>
    </div>
  );
}
