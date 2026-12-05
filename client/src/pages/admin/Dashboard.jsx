import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiAlertTriangle, FiBox, FiDollarSign, FiShoppingBag, FiSlash, FiUsers } from 'react-icons/fi';
import { adminApi } from '../../services/endpoints';
import { getErr, imgUrl, money } from '../../services/api';
import { Empty, PageHeader, Pill, fmtDate } from '../../components/admin/ui';
import Spinner from '../../components/ui/Spinner';
import useInterval from '../../hooks/useInterval';
import useDocumentTitle from '../../hooks/useDocumentTitle';

function CountUp({ value, format = (v) => v }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf; const t0 = performance.now(); const dur = 900;
    const tick = (t) => { const p = Math.min(1, (t - t0) / dur); setV(value * (1 - (1 - p) ** 3)); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format(Math.round(v))}</>;
}

function StatCard({ label, value, Icon, tone = 'text-gold', to, format, i }) {
  const body = (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} whileHover={{ y: -4 }} className="glass h-full rounded-3xl p-5">
      <div className="flex items-center justify-between"><span className="text-sm text-beige/70">{label}</span><span className={`grid h-10 w-10 place-items-center rounded-xl bg-white/5 text-lg ${tone}`}><Icon /></span></div>
      <p className="mt-3 text-3xl font-bold"><CountUp value={value} format={format} /></p>
    </motion.div>
  );
  return to ? <Link to={to} className="block">{body}</Link> : body;
}

function SalesChart({ data }) {
  const max = Math.max(...data.map((d) => d.total), 1);
  return (
    <div className="flex h-56 items-end gap-3" role="img" aria-label="Sales for the last 7 days">
      {data.map((d, i) => (
        <div key={d.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
          <span className="text-[11px] text-beige/0 transition group-hover:text-gold">{money(d.total)}</span>
          <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max((d.total / max) * 100, d.total ? 4 : 1.5)}%` }} transition={{ duration: 0.7, delay: i * 0.05 }}
            title={`${d.date}: ${money(d.total)} · ${d.orders} order(s)`} className={`w-full rounded-t-xl ${d.total ? 'bg-gradient-to-t from-caramel to-gold' : 'bg-white/10'}`} />
          <span className="text-[11px] text-beige/60">{new Date(`${d.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' })}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  useDocumentTitle('Admin dashboard');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = () => adminApi.stats().then((r) => setData(r.data)).catch((e) => setError(getErr(e)));
  useEffect(() => { load(); }, []);
  useInterval(load, 30000); // keeps stock alerts fresh

  if (error) return <Empty text={error} />;
  if (!data) return <Spinner />;
  const { stats, salesByDay, recentOrders, attention, payments } = data;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="A live view of your store" />
      {payments && !payments.online && (
        <div className="mb-5 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-100" role="alert">
          <strong>Online payment is OFF.</strong> Customers can only choose Cash on Delivery. To switch it on, add <code className="rounded bg-black/30 px-1">RAZORPAY_KEY_ID</code> and <code className="rounded bg-black/30 px-1">RAZORPAY_KEY_SECRET</code> to <code className="rounded bg-black/30 px-1">server/.env</code> and restart the backend (see DEPLOYMENT.md → Online payments).
        </div>
      )}
      {payments?.online && (
        <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm text-emerald-100">
          <span><strong>Online payment is ON</strong> ({payments.mode === 'live' ? 'LIVE mode – real money' : 'TEST mode – no real money'}).</span>
          {!payments.webhook && <span className="text-amber-200">Webhook not set: add RAZORPAY_WEBHOOK_SECRET so paid orders are confirmed even if the customer closes the tab.</span>}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard i={0} label="Total sales" value={stats.totalSales} Icon={FiDollarSign} format={money} />
        <StatCard i={1} label="Total orders" value={stats.totalOrders} Icon={FiShoppingBag} to="/admin/orders" />
        <StatCard i={2} label="Customers" value={stats.totalCustomers} Icon={FiUsers} to="/admin/customers" />
        <StatCard i={3} label="Products" value={stats.totalProducts} Icon={FiBox} to="/admin/products" />
        <StatCard i={4} label="Low-stock products" value={stats.lowStock} Icon={FiAlertTriangle} tone="text-amber-300" to="/admin/inventory" />
        <StatCard i={5} label="Out of stock" value={stats.outOfStock} Icon={FiSlash} tone="text-red-300" to="/admin/inventory" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="glass rounded-3xl p-6">
          <h2 className="mb-6 text-xl font-bold">Sales · last 7 days</h2>
          <SalesChart data={salesByDay} />
        </section>

        <section className="glass rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">Stock alerts</h2><Link to="/admin/inventory" className="text-sm text-gold hover:underline">Manage</Link></div>
          {attention.length === 0 ? <p className="text-sm text-emerald-300">All products are well stocked.</p> : (
            <ul className="space-y-3">
              {attention.map((p) => (
                <li key={p._id} className="flex items-center gap-3">
                  <img src={imgUrl(p.images[0])} alt="" className="h-12 w-12 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{p.name}</p><p className={`text-xs ${p.availableQty === 0 ? 'text-red-300' : 'text-amber-300'}`}>{p.availableQty === 0 ? 'Out of stock' : `Only ${p.availableQty} left`}</p></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="glass mt-6 rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">Recent orders</h2><Link to="/admin/orders" className="text-sm text-gold hover:underline">View all</Link></div>
        {recentOrders.length === 0 ? <p className="text-sm text-beige/70">No orders yet.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><tbody>
            {recentOrders.map((o) => (
              <tr key={o._id} className="border-t border-white/5">
                <td className="py-3 font-semibold text-gold">{o.orderId}</td><td>{o.user?.name || o.shippingAddress?.name}</td><td className="text-beige/60">{fmtDate(o.createdAt)}</td>
                <td className="font-semibold">{money(o.totalAmount)}</td><td className="text-right"><Pill>{o.status}</Pill></td>
              </tr>
            ))}
          </tbody></table></div>
        )}
      </section>
    </>
  );
}
