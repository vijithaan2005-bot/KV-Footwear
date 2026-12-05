import { FiRefreshCw } from 'react-icons/fi';
import { money } from '../../services/api';

const toggleIn = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

function Group({ title, children }) {
  return <fieldset className="border-b border-white/10 pb-5"><legend className="mb-3 font-display text-base font-semibold text-gold">{title}</legend>{children}</fieldset>;
}

export default function FilterSidebar({ options, filters, setFilters, reset }) {
  const set = (patch) => setFilters((f) => ({ ...f, ...patch, page: 1 }));
  const { min, max } = options.priceRange;
  const lo = filters.minPrice ?? min;
  const hi = filters.maxPrice ?? max;
  const step = 100;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Filters</h2>
        <button onClick={reset} className="flex items-center gap-1 text-xs text-beige/70 hover:text-gold"><FiRefreshCw /> Reset</button>
      </div>

      <Group title="Price range">
        <div className="mb-2 flex justify-between text-sm text-beige/80"><span>{money(lo)}</span><span>{money(hi)}</span></div>
        <input type="range" aria-label="Minimum price" min={min} max={max} step={step} value={lo} className="mb-2 w-full accent-gold" onChange={(e) => set({ minPrice: Math.min(Number(e.target.value), hi - step) })} />
        <input type="range" aria-label="Maximum price" min={min} max={max} step={step} value={hi} className="w-full accent-gold" onChange={(e) => set({ maxPrice: Math.max(Number(e.target.value), lo + step) })} />
      </Group>

      <Group title="Shoe type">
        <div className="space-y-2">{options.shoeTypes.map((t) => (
          <label key={t} className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="accent-gold" checked={filters.shoeType.includes(t)} onChange={() => set({ shoeType: toggleIn(filters.shoeType, t) })} />{t}</label>
        ))}</div>
      </Group>

      <Group title="Size">
        <div className="flex flex-wrap gap-2">{options.sizes.map((s) => (
          <button key={s} type="button" onClick={() => set({ size: toggleIn(filters.size, s) })} className={`chip ${filters.size.includes(s) ? 'chip-active' : ''}`}>{s}</button>
        ))}</div>
      </Group>

      <Group title="Brand">
        <div className="space-y-2">{options.brands.map((b) => (
          <label key={b} className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="accent-gold" checked={filters.brand.includes(b)} onChange={() => set({ brand: toggleIn(filters.brand, b) })} />{b}</label>
        ))}</div>
      </Group>

      <Group title="Colour">
        <div className="flex flex-wrap gap-2">{options.colors.map((c) => (
          <button key={c} type="button" onClick={() => set({ color: toggleIn(filters.color, c) })} className={`chip ${filters.color.includes(c) ? 'chip-active' : ''}`}>{c}</button>
        ))}</div>
      </Group>

      <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="accent-gold" checked={filters.inStock} onChange={(e) => set({ inStock: e.target.checked })} />Hide out-of-stock</label>
    </div>
  );
}
