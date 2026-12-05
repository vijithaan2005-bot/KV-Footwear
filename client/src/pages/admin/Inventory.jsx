import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiAlertTriangle, FiSlash } from 'react-icons/fi';
import { Empty, PageHeader, TableCard, Td, Th } from '../../components/admin/ui';
import StockBadge from '../../components/ui/StockBadge';
import Spinner from '../../components/ui/Spinner';
import { adminApi } from '../../services/endpoints';
import { getErr, imgUrl } from '../../services/api';
import useInterval from '../../hooks/useInterval';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const TABS = [['', 'All'], ['low', 'Low stock'], ['out', 'Out of stock'], ['ok', 'Healthy']];

function Row({ p, onSaved }) {
  const [qty, setQty] = useState(String(p.availableQty));
  const [thr, setThr] = useState(String(p.lowStockThreshold));
  const [busy, setBusy] = useState(false);
  // follow the server if stock changes elsewhere (e.g. a customer order)
  useEffect(() => { setQty(String(p.availableQty)); setThr(String(p.lowStockThreshold)); }, [p.availableQty, p.lowStockThreshold]);

  const dirty = Number(qty) !== p.availableQty || Number(thr) !== p.lowStockThreshold;
  const valid = qty !== '' && thr !== '' && Number.isInteger(Number(qty)) && Number(qty) >= 0 && Number(thr) >= 0;
  const save = async (next = {}) => {
    setBusy(true);
    try {
      await adminApi.updateStock(p._id, { availableQty: Number(next.qty ?? qty), lowStockThreshold: Number(next.thr ?? thr) });
      toast.success(`${p.name}: stock updated`);
      onSaved();
    } catch (e) { toast.error(getErr(e)); } finally { setBusy(false); }
  };

  return (
    <tr className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
      <Td><div className="flex items-center gap-3"><img src={imgUrl(p.images[0])} alt="" className="h-12 w-12 rounded-xl object-cover" /><div><p className="font-semibold">{p.name}</p><p className="text-xs capitalize text-beige/60">{p.gender} · {p.shoeType}</p></div></div></Td>
      <Td><StockBadge product={p} compact short /></Td>
      <Td><input type="number" min="0" aria-label={`Available quantity for ${p.name}`} className="input !w-24 !py-2" value={qty} onChange={(e) => setQty(e.target.value)} /></Td>
      <Td><input type="number" min="0" aria-label={`Low-stock threshold for ${p.name}`} className="input !w-20 !py-2" value={thr} onChange={(e) => setThr(e.target.value)} /></Td>
      <Td className="text-beige/60">{p.totalStock}</Td>
      <Td className="text-right"><div className="flex justify-end gap-2">
        <button disabled={busy} onClick={() => save({ qty: p.availableQty + 10 })} className="btn-ghost !px-3 !py-2 text-xs" title="Add 10 pairs">+10</button>
        <button disabled={!dirty || !valid || busy} onClick={() => save()} className="btn-primary !px-4 !py-2 text-xs">{busy ? 'Saving…' : 'Save'}</button></div></Td>
    </tr>
  );
}

export default function Inventory() {
  useDocumentTitle('Admin · Inventory');
  const [tab, setTab] = useState('');
  const [items, setItems] = useState(null);
  const [counts, setCounts] = useState({ low: 0, out: 0 });

  const load = useCallback(async () => {
    try {
      const [list, low, out] = await Promise.all([adminApi.inventory({ status: tab || undefined }), adminApi.inventory({ status: 'low' }), adminApi.inventory({ status: 'out' })]);
      setItems(list.data.products); setCounts({ low: low.data.products.length, out: out.data.products.length });
    } catch (e) { toast.error(getErr(e)); }
  }, [tab]);
  useEffect(() => { setItems(null); load(); }, [load]);
  useInterval(load, 30000);

  return (
    <>
      <PageHeader title="Inventory" subtitle="Update quantities and watch stock levels. Changes apply instantly in the store." />
      {(counts.out > 0 || counts.low > 0) && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          {counts.out > 0 && <button onClick={() => setTab('out')} className="flex items-center gap-3 rounded-2xl border border-red-400/40 bg-red-400/10 p-4 text-left text-red-200"><FiSlash className="text-2xl" /><span><strong>{counts.out}</strong> product{counts.out > 1 ? 's are' : ' is'} out of stock</span></button>}
          {counts.low > 0 && <button onClick={() => setTab('low')} className="flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-left text-amber-200"><FiAlertTriangle className="text-2xl" /><span><strong>{counts.low}</strong> product{counts.low > 1 ? 's are' : ' is'} running low</span></button>}
        </div>
      )}
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">{TABS.map(([v, l]) => <button key={l} role="tab" aria-selected={tab === v} onClick={() => setTab(v)} className={`chip !px-4 !py-1.5 text-sm ${tab === v ? 'chip-active' : ''}`}>{l}</button>)}</div>
      {!items ? <Spinner /> : items.length === 0 ? <Empty text="Nothing here." /> : (
        <TableCard>
          <thead><tr className="border-b border-white/10"><Th>Product</Th><Th>Status</Th><Th>Available</Th><Th>Alert at</Th><Th>Total</Th><Th className="text-right">Update</Th></tr></thead>
          <tbody>{items.map((p) => <Row key={p._id} p={p} onSaved={load} />)}</tbody>
        </TableCard>
      )}
    </>
  );
}
