import { motion } from 'framer-motion';

export default function Spinner({ label = 'Loading…', full = false }) {
  return (
    <div className={`grid place-items-center ${full ? 'min-h-[60vh]' : 'py-16'}`} role="status">
      <div className="flex flex-col items-center gap-4">
        <motion.div
          className="h-12 w-12 rounded-full border-4 border-white/10 border-t-gold"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
        />
        <span className="text-sm text-beige/70">{label}</span>
      </div>
    </div>
  );
}
