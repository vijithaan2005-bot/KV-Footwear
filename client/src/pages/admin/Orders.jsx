import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiSearch } from 'react-icons/fi';
import { ConfirmDialog, Empty, PageHeader, Pill, TableCard, Td, Th, fmtDateTime } from '../../components/admin/ui';
import OrderModal from '../../components/admin/OrderModal';
import Spinner from '../../components/ui/Spinner';
import { adminApi } from '../../services/endpoints';
import { getErr, money } from '../../services/api';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const TABS = ['', 'Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const SETTABLE = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered']; // Cancel is done from the order window
const SORTS = [['newest', 'Newest first'], ['oldest', 'Oldest first'], ['amount_desc', 'Highest amount'], ['amount_asc', 'Lowest amount']];
const isFinal = (o) => ['Delivered', 'Cancelled'].includes(o.status);
const unpaidOnline = (o) => o.paymentMethod === 'RAZORPAY' && o.paymentStatus !== 'paid';
const locked = (o) => isFinal(o) || unpaidOnline(o);         // cannot be changed from the list
const ymd = (d) => d.toLocaleDateString('en-CA');            // YYYY-MM-DD in the browser's (local) time
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };

export default function Orders() {
  useDocumentTitle('Admin · Orders');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('newest');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [limit, setLimit] = useState(20);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [bulkStatus, setBulkStatus] = useState('Processing');
  const [confirm, setConfirm] = useState(null);   // { kind: 'bulk' } | { kind: 'one', order, status }
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => adminApi.orders({ status: status || undefined, q: q || undefined, sort, from: from || undefined, to: to || undefined, page, limit })
    .then((r) => setData(r.data)).catch((e) => toast.error(getErr(e))), [status, q, sort, from, to, page, limit]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { setPage(1); setSelected(new Set()); }, [status, q, sort, from, to, limit]);

  const selectable = useMemo(() => (data ? data.orders.filter((o) => !locked(o)) : []), [data]);
  const allTicked = selectable.length > 0 && selectable.every((o) => selected.has(o._id));
  const toggle = (id) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => setSelected(allTicked ? new Set() : new Set(selectable.map((o) => o._id)));

  // ---- change ONE order (only the order in that row is sent to the server) ----
  const changeOne = async (order, next) => {
    if (next === order.status) return;
    if (next === 'Delivered') return setConfirm({ kind: 'one', order, status: next });   // final – ask first
    await saveOne(order, next);
  };
  const saveOne = async (order, next) => {
    setBusy(true);
    try {
      const { data: r } = await adminApi.updateOrderStatus(order._id, { status: next });
      toast.success(`${order.orderId} → ${next}`);
      setData((d) => ({ ...d, orders: d.orders.map((o) => (o._id === order._id ? { ...o, ...r.order } : o)) }));  // instant, that row only
      load();                                                                                                    // then refresh counts / filters
    } catch (e) { toast.error(getErr(e)); load(); } finally { setBusy(false); setConfirm(null); }
  };

  // ---- change MANY orders to the same status (only the ticked ones) ----
  const applyBulk = async () => {
    setBusy(true);
    try {
      const { data: r } = await adminApi.bulkOrderStatus({ ids: [...selected], status: bulkStatus });
      toast.success(`${r.updated.length} order${r.updated.length === 1 ? '' : 's'} set to ${bulkStatus}`);
      if (r.skipped.length) toast(`${r.skipped.length} skipped: ${r.skipped.slice(0, 3).map((s) => `${s.orderId} (${s.reason})`).join(', ')}${r.skipped.length > 3 ? '…' : ''}`, { icon: 'ℹ️', duration: 7000 });
      if (r.failed.length) toast.error(`${r.failed.length} could not be updated`);
      setSelected(new Set()); load();
    } catch (e) { toast.error(getErr(e)); } finally { setBusy(false); setConfirm(null); }
  };

  const tabCount = (t) => (data ? (t ? data.counts[t] : Object.values(data.counts).reduce((a, b) => a + b, 0)) : 0);
  const quick = (a, b) => { setFrom(a); setTo(b); };

  return (
    <>
      <PageHeader title="Orders" subtitle="Sort by date, change one order, or tick several and update them together">
        <div className="relative"><FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-beige/50" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by order ID" aria-label="Search by order ID" className="input !w-52 !py-2.5 !pl-9" /></div>
      </PageHeader>

      <div className="glass mb-4 flex flex-wrap items-end gap-3 rounded-2xl p-4">
        <label className="text-sm"><span className="label">Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input !w-auto !py-2">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="text-sm"><span className="label">From date</span><input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="input !w-auto !py-2" /></label>
        <label className="text-sm"><span className="label">To date</span><input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="input !w-auto !py-2" /></label>
        <div className="flex flex-wrap gap-2 pb-0.5">
          <button onClick={() => quick(ymd(new Date()), ymd(new Date()))} className="chip">Today</button>
          <button onClick={() => quick(daysAgo(6), ymd(new Date()))} className="chip">Last 7 days</button>
          <button onClick={() => quick(daysAgo(29), ymd(new Date()))} className="chip">Last 30 days</button>
          {(from || to) && <button onClick={() => quick('', '')} className="chip">Clear dates</button>}
        </div>
        <label className="ml-auto text-sm"><span className="label">Per page</span>
          <select value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="input !w-auto !py-2">{[20, 50, 100].map((n) => <option key={n}>{n}</option>)}</select></label>
      </div>

      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {TABS.map((f) => <button key={f || 'all'} role="tab" aria-selected={status === f} onClick={() => setStatus(f)} className={`chip !px-4 !py-1.5 text-sm ${status === f ? 'chip-active' : ''}`}>{f || 'All'}{data ? ` (${tabCount(f)})` : ''}</button>)}
      </div>

      {selected.size > 0 && (
        <div className="sticky top-2 z-20 mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-gold/50 bg-choc-900/95 p-4 shadow-glow backdrop-blur" role="region" aria-label="Bulk update">
          <strong>{selected.size} order{selected.size > 1 ? 's' : ''} selected</strong>
          <span className="text-sm text-beige/70">Set all to</span>
          <select aria-label="Status for selected orders" value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)} className="input !w-auto !py-2">{SETTABLE.map((s) => <option key={s}>{s}</option>)}</select>
          <button onClick={() => setConfirm({ kind: 'bulk' })} className="btn-primary !py-2 text-sm">Apply to selected</button>
          <button onClick={() => setSelected(new Set())} className="btn-ghost !py-2 text-sm">Clear selection</button>
        </div>
      )}

      {!data ? <Spinner /> : data.orders.length === 0 ? <Empty text="No orders found." /> : (
        <>
          <TableCard>
            <thead><tr className="border-b border-white/10">
              <Th className="w-10"><input type="checkbox" aria-label="Select all orders on this page" checked={allTicked} onChange={toggleAll} disabled={!selectable.length} className="accent-gold" /></Th>
              <Th>Order</Th><Th>Customer</Th><Th>Placed</Th><Th>Total</Th><Th>Payment</Th><Th>Status</Th><Th className="text-right">Details</Th></tr></thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o._id} className={`border-b border-white/5 last:border-0 hover:bg-white/[0.04] ${selected.has(o._id) ? 'bg-gold/10' : ''}`}>
                  <Td><input type="checkbox" aria-label={`Select ${o.orderId}`} checked={selected.has(o._id)} disabled={locked(o)} onChange={() => toggle(o._id)} className="accent-gold disabled:opacity-30" /></Td>
                  <Td className="font-semibold text-gold">{o.orderId}</Td>
                  <Td><p className="font-medium">{o.user?.name || o.shippingAddress.name}</p><p className="text-xs text-beige/60">{o.shippingAddress.city} · {o.items.reduce((s, i) => s + i.quantity, 0)} item(s)</p></Td>
                  <Td className="whitespace-nowrap text-beige/70">{fmtDateTime(o.createdAt)}</Td>
                  <Td className="font-semibold">{money(o.totalAmount)}</Td>
                  <Td><span className="text-xs">{o.paymentMethod === 'COD' ? 'COD' : 'Online'}</span> <Pill kind={o.paymentStatus}>{o.paymentStatus}</Pill></Td>
                  <Td>
                    {isFinal(o) ? <Pill>{o.status}</Pill> : unpaidOnline(o) ? <span className="text-xs text-amber-300">Awaiting online payment</span> : (
                      <select aria-label={`Status of ${o.orderId}`} value={o.status} disabled={busy} onChange={(e) => changeOne(o, e.target.value)} className="input !w-36 !py-1.5 text-sm">{SETTABLE.map((s) => <option key={s}>{s}</option>)}</select>
                    )}
                  </Td>
                  <Td className="text-right"><button onClick={() => setOpen(o)} className="btn-ghost !px-3 !py-1.5 text-xs">View</button></Td>
                </tr>
              ))}
            </tbody>
          </TableCard>
          <p className="mt-3 text-xs text-beige/50">Changing the status in a row updates <strong>only that order</strong>. Tick several rows to update just those together. Delivered and cancelled orders are final; unpaid online orders can't be shipped.</p>
          {data.pages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-3 text-sm">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-ghost !px-4 !py-2">Previous</button>
              <span className="text-beige/70">Page {page} of {data.pages} · {data.total} orders</span>
              <button disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className="btn-ghost !px-4 !py-2">Next</button>
            </div>
          )}
        </>
      )}

      <OrderModal order={open} onClose={() => setOpen(null)} onChanged={(o) => { setOpen(o); setData((d) => ({ ...d, orders: d.orders.map((x) => (x._id === o._id ? { ...x, ...o } : x)) })); load(); }} />
      <ConfirmDialog open={!!confirm} busy={busy} title={confirm?.kind === 'bulk' ? `Set ${selected.size} order(s) to ${bulkStatus}?` : `Mark ${confirm?.order?.orderId} as ${confirm?.status}?`} confirmLabel="Yes, update"
        message={(confirm?.kind === 'bulk' ? bulkStatus : confirm?.status) === 'Delivered' ? 'Delivered is final: these orders can no longer be changed or cancelled.' : confirm?.kind === 'bulk' ? 'Only the orders you ticked will change. Orders that are already delivered or cancelled are skipped automatically.' : ''}
        onConfirm={() => (confirm.kind === 'bulk' ? applyBulk() : saveOne(confirm.order, confirm.status))} onClose={() => setConfirm(null)} />
    </>
  );
}
