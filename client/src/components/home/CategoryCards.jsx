import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { FiArrowRight } from 'react-icons/fi';
import { IMAGES, MEN_TYPES, WOMEN_TYPES } from '../../assets/images';
import { categoryApi } from '../../services/endpoints';
import { fadeUp, floatLoop } from '../../animations/variants';
import StageLane from './StageLane';

// Shown until the live list loads (or if the API is unreachable). Slugs match the seeded categories.
const fallback = (gender, names) => names.map((name) => ({ _id: `${gender}-${name}`, name, slug: `${gender}-${name.toLowerCase()}` }));

function TiltCard({ gender, title, tagline, image, thumbs, types, cta, delay }) {
  const to = `/${gender}`;
  const mx = useMotionValue(0), my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [9, -9]), { stiffness: 150, damping: 15 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-11, 11]), { stiffness: 150, damping: 15 });
  const onMove = (e) => { const r = e.currentTarget.getBoundingClientRect(); mx.set((e.clientX - r.left) / r.width - 0.5); my.set((e.clientY - r.top) / r.height - 0.5); };
  const reset = () => { mx.set(0); my.set(0); };

  return (
    <motion.div variants={fadeUp} custom={delay} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} style={{ perspective: 1200 }}>
      <motion.div animate={floatLoop(10, 6 + delay)}>
        <motion.div onMouseMove={onMove} onMouseLeave={reset} style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }} className="group">
          <div className="glass relative overflow-hidden rounded-[2rem] shadow-card">
            <Link to={to} className="relative block h-80 overflow-hidden sm:h-96" aria-label={cta}>
              <img src={image} alt={`${title} footwear`} loading="lazy" className="h-full w-full object-cover transition duration-[1200ms] group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-choc-900 via-choc-900/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-7" style={{ transform: 'translateZ(50px)' }}>
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-caramel">{tagline}</p>
                <h3 className="mt-1 text-4xl font-bold">{title}</h3>
              </div>
            </Link>
            <div className="p-7">
              <div className="mb-5 grid grid-cols-3 gap-3">
                {thumbs.map((t, i) => <Link key={i} to={to} tabIndex={-1} aria-hidden><img src={t} alt="" loading="lazy" className="aspect-square rounded-2xl object-cover transition duration-500 group-hover:scale-105" /></Link>)}
              </div>
              {/* each category is its own link: /men?category=men-formal – works after deployment, on refresh and when shared */}
              <div className="mb-6 flex flex-wrap gap-2">
                {types.map((t) => <Link key={t._id} to={`${to}?category=${encodeURIComponent(t.slug)}`} className="chip">{t.name}</Link>)}
              </div>
              <Link to={to} className="btn-primary w-full sm:w-auto">{cta} <FiArrowRight className="transition group-hover:translate-x-1" /></Link>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export default function CategoryCards() {
  const [cats, setCats] = useState({ men: fallback('men', MEN_TYPES), women: fallback('women', WOMEN_TYPES) });

  useEffect(() => {
    categoryApi.list().then((r) => {
      const live = r.data.categories.filter((c) => c.productCount > 0); // hide categories that are still empty
      setCats({ men: live.filter((c) => c.gender === 'men'), women: live.filter((c) => c.gender === 'women') });
    }).catch(() => {}); // keep the fallback list if the API is down
  }, []);

  return (
    <section id="categories" className="section relative z-20 py-24">
      <StageLane side="hide" />
      <div className="mx-auto mb-14 max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-caramel">Shop by category</p>
        <h2 className="mt-3 text-4xl font-bold sm:text-5xl">Find <span className="gold-text">your</span> pair</h2>
      </div>
      <div className="grid gap-10 lg:grid-cols-2">
        <TiltCard gender="men" title="Men's Collection" tagline="Bold · Refined" image={IMAGES.menHero} thumbs={IMAGES.menThumbs} types={cats.men} cta="Explore Men" delay={0} />
        <TiltCard gender="women" title="Women's Collection" tagline="Elegant · Effortless" image={IMAGES.womenHero} thumbs={IMAGES.womenThumbs} types={cats.women} cta="Explore Women" delay={1} />
      </div>
    </section>
  );
}
