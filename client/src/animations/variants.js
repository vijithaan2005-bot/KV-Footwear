export const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.7, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] } }),
};
export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.09 } } };
export const pageVariants = {
  initial: { opacity: 0, y: 18 },
  enter: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' } },
  exit: { opacity: 0, y: -12, transition: { duration: 0.25 } },
};
export const floatLoop = (amp = 12, dur = 5) => ({ y: [0, -amp, 0], transition: { duration: dur, repeat: Infinity, ease: 'easeInOut' } });
