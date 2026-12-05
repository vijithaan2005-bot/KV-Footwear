import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiCheck, FiPackage } from 'react-icons/fi';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';
import { orderApi } from '../services/endpoints';
import { getErr, imgUrl, money } from '../services/api';
import { ORDER_STEPS } from '../services/constants';
import useDocumentTitle from '../hooks/useDocumentTitle';

function Tracker({ status }) {
  if (status === 'Cancelled') return <p className="rounded-xl bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-300">This order was cancelled</p>;
  const current = ORDER_STEPS.indexOf(status);
  return (
    <ol className="flex items-center" aria-label={`Order status: ${status}`}>
      {ORDER_STEPS.map((s, i) => (
        <li key={s} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center gap-1">
            <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold transition ${i <= current ? 'bg-gold text-choc-900' : 'bg-white/10 text-beige/50'}`}>{i < current ? <FiCheck /> : i + 1}</span>
            <span className={`hidden text-[11px] sm:block ${i <= current ? 'text-gold' : 'text-beige/50'}`}>{s}</span>
          </div>
          {i < ORDER_STEPS.length - 1 && <span className={`mx-1 h-0.5 flex-1 ${i < current ? 'bg-gold' : 'bg-white/10'}`} />}
        </li>
      ))}
    </ol>
  );
}

export default function Orders() {
  useDocumentTitle('My Orders');
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => orderApi.mine().then((r) => setOrders(r.data.orders)).catch((e) => setError(getErr(e))), []);
  useEffect(() => { load(); }, [load]);

  const cancel = async (orderId) => {
    if (!window.confirm('Cancel this order?')) return;
    try { await orderApi.cancel(orderId); toast.success('Order cancelled'); load(); } catch (e) { toast.error(getErr(e)); }
  };

  if (error) return <div className="section py-24 text-center text-red-300">{error}</div>;
  if (!orders) return <Spinner full />;

  return (
    <div className="section py-10">
      <h1 className="mb-8 text-4xl font-bold">My <span className="gold-text">Orders</span></h1>
      {orders.length === 0 ? <EmptyState icon={<FiPackage />} title="No orders yet" text="When you place an order it will appear here." cta="Start shopping" to="/men" /> : (
        <div className="space-y-6">
          {orders.map((o, idx) => (
            <motion.article key={o._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }} className="glass rounded-3xl p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div><p className="text-xs uppercase tracking-wider text-beige/60">Order ID</p><p className="text-lg font-bold text-gold">{o.orderId}</p></div>
                <div className="text-sm text-beige/70"><p>{new Date(o.createdAt).toLocaleDateString('en-IN', { dateStyle: 'long' })}</p><p>{o.paymentMethod === 'COD' ? 'Cash on Delivery' : `Online · ${o.paymentStatus}`}</p></div>
                <div className="text-right"><p className="text-xs uppercase tracking-wider text-beige/60">Total</p><p className="text-xl font-bold">{money(o.totalAmount)}</p></div>
              </div>
              <Tracker status={o.status} />
              <ul className="mt-6 grid gap-4 sm:grid-cols-2">
                {o.items.map((i, k) => (
                  <li key={k} className="flex gap-3 rounded-2xl bg-white/5 p-3"><img src={imgUrl(i.image)} alt="" className="h-16 w-16 rounded-xl object-cover" />
                    <div className="text-sm"><p className="font-semibold">{i.name}</p><p className="text-beige/60">{i.size ? `Size ${i.size} · ` : ''}Qty {i.quantity} · {money(i.price)}</p></div></li>
                ))}
              </ul>
              {['Pending', 'Confirmed'].includes(o.status) && <button onClick={() => cancel(o.orderId)} className="btn-ghost mt-5 !py-2 text-sm">Cancel order</button>}
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
}
