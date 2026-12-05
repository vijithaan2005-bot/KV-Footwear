import { motion } from 'framer-motion';
import { fadeUp } from '../../animations/variants';

export default function Reveal({ children, i = 0, className = '', as = 'div' }) {
  const Tag = motion[as];
  return (
    <Tag className={className} variants={fadeUp} custom={i} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }}>
      {children}
    </Tag>
  );
}
