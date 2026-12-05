import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function EmptyState({ icon, title, text, cta, to = '/' }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass mx-auto my-16 max-w-lg rounded-3xl p-10 text-center">
      <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-gold/15 text-3xl text-gold">{icon}</div>
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="mt-2 text-beige/70">{text}</p>
      {cta && <Link to={to} className="btn-primary mt-6">{cta}</Link>}
    </motion.div>
  );
}
