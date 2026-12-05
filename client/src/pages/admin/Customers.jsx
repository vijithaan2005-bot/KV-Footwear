import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ConfirmDialog, Empty, PageHeader, Pill, TableCard, Td, Th, fmtDate } from '../../components/admin/ui';
import Spinner from '../../components/ui/Spinner';
import { adminApi } from '../../services/endpoints';
import { getErr, money } from '../../services/api';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function Customers() {
  useDocumentTitle('Admin · Customers');
  const [list, setList] = useState(null);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = () => adminApi.customers().then((r) => setList(r.data.customers)).catch((e) => toast.error(getErr(e)));
  useEffect(() => { load(); }, []);

  const toggle = async () => {
    setBusy(true);
    try { await adminApi.toggleCustomer(target._id); toast.success(target.isActive ? 'Account disabled' : 'Account enabled'); setTarget(null); load(); } catch (e) { toast.error(getErr(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Customers" subtitle={list ? `${list.length} registered customer${list.length === 1 ? '' : 's'}` : ''} />
      {!list ? <Spinner /> : list.length === 0 ? <Empty text="No customers yet." /> : (
        <TableCard>
          <thead><tr className="border-b border-white/10"><Th>Customer</Th><Th>Phone</Th><Th>Joined</Th><Th>Orders</Th><Th>Spent</Th><Th>Status</Th><Th className="text-right">Action</Th></tr></thead>
          <tbody>{list.map((c) => (
            <tr key={c._id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
              <Td><p className="font-semibold">{c.name}</p><p className="text-xs text-beige/60">{c.email}</p></Td>
              <Td className="text-beige/70">{c.phone || '—'}</Td><Td className="text-beige/70">{fmtDate(c.createdAt)}</Td>
              <Td>{c.orders}</Td><Td className="font-semibold">{money(c.spent)}</Td>
              <Td><Pill kind={c.isActive ? 'active' : 'disabled'}>{c.isActive ? 'Active' : 'Disabled'}</Pill></Td>
              <Td className="text-right"><button onClick={() => setTarget(c)} className="btn-ghost !px-4 !py-1.5 text-xs">{c.isActive ? 'Disable' : 'Enable'}</button></Td>
            </tr>))}</tbody>
        </TableCard>
      )}
      <ConfirmDialog open={!!target} busy={busy} danger={target?.isActive} title={target?.isActive ? 'Disable account?' : 'Enable account?'} confirmLabel={target?.isActive ? 'Disable' : 'Enable'}
        message={target?.isActive ? `${target?.name} will no longer be able to log in or place orders.` : `${target?.name} will be able to log in again.`} onConfirm={toggle} onClose={() => setTarget(null)} />
    </>
  );
}
