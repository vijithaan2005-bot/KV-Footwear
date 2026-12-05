import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function Logo({ size = 'md' }) {
  const big = size === 'lg';
  return (
    <Link to="/" className="group flex items-center gap-3" aria-label="KV Footwear home">
      <motion.span
        whileHover={{ rotateY: 180 }}
        transition={{ duration: 0.6 }}
        style={{ transformStyle: 'preserve-3d' }}
        className={`grid place-items-center rounded-xl bg-gradient-to-br from-beige via-gold to-caramel font-display font-extrabold text-choc-900 shadow-glow ${big ? 'h-14 w-14 text-2xl' : 'h-10 w-10 text-lg'}`}
      >
        KV
      </motion.span>
      <span className="leading-none">
        <span className={`block font-display font-bold tracking-wide gold-text ${big ? 'text-2xl' : 'text-lg'}`}>KV Footwear</span>
        <span className="block text-[10px] uppercase tracking-[0.3em] text-beige/60">Walk with KV</span>
      </span>
    </Link>
  );
}
