import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiArrowRight } from 'react-icons/fi';
import ParallaxWord from '../ui/ParallaxWord';
import { fadeUp, stagger } from '../../animations/variants';
import StageLane from './StageLane';

/* Final stop: shoe hovers top-centre, copy sits underneath. */
export default function FinalCTA() {
  return (
    <section className="relative z-20 flex min-h-screen items-end overflow-hidden pb-16 md:pb-20">
      <StageLane variant={3} side="center" />
      <ParallaxWord className="top-1/4" from="25%" to="-25%">WALK</ParallaxWord>
      <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }} className="section relative text-center text-lift">
        <motion.h2 variants={fadeUp} className="text-4xl font-bold leading-tight sm:text-6xl">Walk Bold. Walk Different.<br /><span className="gold-text">Walk with KV.</span></motion.h2>
        <motion.p variants={fadeUp} className="mx-auto mt-4 max-w-xl text-beige/80">Find the pair that fits your story. Free delivery on orders over ₹1,999.</motion.p>
        <motion.div variants={fadeUp} className="mt-8 flex flex-wrap justify-center gap-4">
          <Link to="/men" className="btn-primary">Shop Men <FiArrowRight /></Link>
          <Link to="/women" className="btn-ghost">Shop Women <FiArrowRight /></Link>
        </motion.div>
      </motion.div>
    </section>
  );
}
