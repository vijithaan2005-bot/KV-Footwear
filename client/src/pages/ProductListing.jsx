import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiFilter, FiX } from 'react-icons/fi';
import ProductCard from '../components/ui/ProductCard';
import ProductSkeleton from '../components/ui/ProductSkeleton';
import EmptyState from '../components/ui/EmptyState';
import FilterSidebar from '../components/products/FilterSidebar';
import { categoryApi, productApi } from '../services/endpoints';
import { getErr } from '../services/api';
import useDocumentTitle from '../hooks/useDocumentTitle';

const SORTS = [
  { v: 'newest', l: 'Newest' }, { v: 'popularity', l: 'Popularity' }, { v: 'price_asc', l: 'Price: Low to High' },
  { v: 'price_desc', l: 'Price: High to Low' }, { v: 'rating', l: 'Top Rated' },
];
const initial = { shoeType: [], brand: [], size: [], color: [], minPrice: null, maxPrice: null, sort: 'newest', inStock: false, page: 1 };
const EMPTY_OPTIONS = { brands: [], colors: [], shoeTypes: [], sizes: [], priceRange: { min: 0, max: 10000 } };

const COPY = {
  men: { title: "Men's Footwear", sub: 'Sneakers, formals, casuals, sports shoes and sandals built to be seen in.' },
  women: { title: "Women's Footwear", sub: 'Heels, flats, sneakers, sandals, casuals and sports footwear with effortless elegance.' },
};

export default function ProductListing({ gender }) {
  const copy = COPY[gender];
  const [searchParams] = useSearchParams();
  const category = searchParams.get('category') || '';      // e.g. /men?category=men-loafers  (works on refresh, bookmarks and after deployment)
  const [cats, setCats] = useState([]);
  const activeCat = cats.find((c) => c.slug === category);
  useDocumentTitle(activeCat ? `${activeCat.name} – ${copy.title}` : copy.title);
  const [filters, setFilters] = useState(initial);
  const [options, setOptions] = useState(EMPTY_OPTIONS);
  const [data, setData] = useState({ products: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [drawer, setDrawer] = useState(false);

  // reset when switching between men / women
  useEffect(() => { setFilters(initial); }, [gender]);
  useEffect(() => { productApi.filters({ gender }).then((r) => setOptions(r.data)).catch(() => {}); }, [gender]);
  // only categories that have at least one visible product are shown, so shoppers never land on an empty page
  useEffect(() => { categoryApi.list({ gender }).then((r) => setCats(r.data.categories.filter((c) => c.productCount > 0))).catch(() => {}); }, [gender]);
  useEffect(() => { setFilters((f) => ({ ...f, page: 1 })); }, [category]);

  const params = useMemo(() => {
    const p = { gender, sort: filters.sort, page: filters.page, limit: 12 };
    if (category) p.category = category;
    ['shoeType', 'brand', 'size', 'color'].forEach((k) => { if (filters[k].length) p[k] = filters[k].join(','); });
    if (filters.minPrice != null) p.minPrice = filters.minPrice;
    if (filters.maxPrice != null) p.maxPrice = filters.maxPrice;
    if (filters.inStock) p.inStock = true;
    return p;
  }, [gender, filters, category]);

  const load = useCallback(() => {
    setLoading(true); setError('');
    return productApi.list(params).then((r) => setData(r.data)).catch((e) => setError(getErr(e))).finally(() => setLoading(false));
  }, [params]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]); // debounce slider drags

  const sidebar = <FilterSidebar options={options} filters={filters} setFilters={setFilters} reset={() => setFilters(initial)} />;

  return (
    <div className="section py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10 text-center">
        <h1 className="text-4xl font-bold sm:text-5xl"><span className="gold-text">{copy.title}</span></h1>
        <p className="mx-auto mt-3 max-w-2xl text-beige/75">{copy.sub}</p>
        {cats.length > 0 && (
          <nav aria-label="Categories" className="mt-6 flex flex-wrap justify-center gap-2">
            <Link to={`/${gender}`} className={`chip !px-4 !py-1.5 text-sm ${!category ? 'chip-active' : ''}`}>All</Link>
            {cats.map((c) => (
              <Link key={c._id} to={`/${gender}?category=${encodeURIComponent(c.slug)}`} aria-current={category === c.slug ? 'page' : undefined} className={`chip !px-4 !py-1.5 text-sm ${category === c.slug ? 'chip-active' : ''}`}>{c.name}</Link>
            ))}
          </nav>
        )}
      </motion.div>

      <div className="grid gap-8 lg:grid-cols-[270px_1fr]">
        <aside className="glass hidden h-fit rounded-3xl p-6 lg:sticky lg:top-24 lg:block">{sidebar}</aside>

        <section>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-beige/70">{loading ? 'Loading…' : `${data.total} product${data.total === 1 ? '' : 's'}`}</p>
            <div className="flex items-center gap-3">
              <button onClick={() => setDrawer(true)} className="btn-ghost !px-4 !py-2 text-sm lg:hidden"><FiFilter /> Filters</button>
              <label className="flex items-center gap-2 text-sm"><span className="sr-only sm:not-sr-only text-beige/70">Sort by</span>
                <select value={filters.sort} onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value, page: 1 }))} className="input !w-auto !py-2 text-sm">
                  {SORTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
                </select>
              </label>
            </div>
          </div>

          {error ? (
            <div className="glass rounded-3xl p-10 text-center"><p className="text-red-300">{error}</p><button onClick={load} className="btn-primary mt-5">Try again</button></div>
          ) : loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3"><ProductSkeleton count={6} /></div>
          ) : data.products.length === 0 ? (
            <EmptyState icon="👟" title="No shoes match your filters" text="Try widening the price range or clearing a few filters." cta={category ? `See all ${gender}'s footwear` : ""} to={`/${gender}`} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{data.products.map((p, i) => <ProductCard key={p._id} product={p} index={i} />)}</div>
          )}

          {data.pages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
                <button key={n} onClick={() => { setFilters((f) => ({ ...f, page: n })); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={`h-10 w-10 rounded-full text-sm font-semibold transition ${filters.page === n ? 'bg-gold text-choc-900' : 'glass hover:border-gold'}`}>{n}</button>
              ))}
            </div>
          )}
        </section>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-black/60" onClick={() => setDrawer(false)} />
          <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} className="glass-strong absolute inset-y-0 left-0 w-[85%] max-w-sm overflow-y-auto p-6">
            <button onClick={() => setDrawer(false)} aria-label="Close filters" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full hover:bg-white/10"><FiX /></button>
            {sidebar}
            <button onClick={() => setDrawer(false)} className="btn-primary mt-6 w-full">Show {data.total} results</button>
          </motion.div>
        </div>
      )}
    </div>
  );
}
