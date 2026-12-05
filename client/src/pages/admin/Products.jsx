import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit2, FiPlus, FiSearch, FiTrash2 } from 'react-icons/fi';
import { ConfirmDialog, Empty, PageHeader, Pill, TableCard, Td, Th } from '../../components/admin/ui';
import ProductFormModal from '../../components/admin/ProductFormModal';
import StockBadge from '../../components/ui/StockBadge';
import Spinner from '../../components/ui/Spinner';
import { adminApi } from '../../services/endpoints';
import { getErr, imgUrl, money } from '../../services/api';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function Products() {
  useDocumentTitle('Admin · Products');
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [q, setQ] = useState('');
  const [gender, setGender] = useState('');
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, object = edit
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => adminApi.products({ q: q || undefined, gender: gender || undefined }).then((r) => setProducts(r.data.products)).catch((e) => toast.error(getErr(e))), [q, gender]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { adminApi.categories().then((r) => setCategories(r.data.categories.filter((c) => c.isActive))).catch(() => {}); }, []);

  const toggleActive = async (p) => {
    try { await adminApi.updateProduct(p._id, { isActive: !p.isActive }); toast.success(p.isActive ? 'Hidden from store' : 'Now visible in store'); load(); } catch (e) { toast.error(getErr(e)); }
  };
  const remove = async () => {
    setBusy(true);
    try { await adminApi.deleteProduct(deleting._id); toast.success('Product deleted'); setDeleting(null); load(); } catch (e) { toast.error(getErr(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Products" subtitle="Add, edit, price and hide products">
        <div className="relative"><FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-beige/50" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search products" className="input !w-56 !py-2.5 !pl-9" /></div>
        <select value={gender} onChange={(e) => setGender(e.target.value)} aria-label="Filter by collection" className="input !w-auto !py-2.5"><option value="">All collections</option><option value="men">Men</option><option value="women">Women</option></select>
        <button onClick={() => setEditing(null)} className="btn-primary !py-2.5"><FiPlus /> Add product</button>
      </PageHeader>

      {!products ? <Spinner /> : products.length === 0 ? <Empty text="No products found." /> : (
        <TableCard>
          <thead><tr className="border-b border-white/10"><Th>Product</Th><Th>Category</Th><Th>Price</Th><Th>Stock</Th><Th>Status</Th><Th className="text-right">Actions</Th></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                <Td><div className="flex items-center gap-3"><img src={imgUrl(p.images[0])} alt="" className="h-12 w-12 rounded-xl object-cover" /><div><p className="font-semibold">{p.name}</p><p className="text-xs text-beige/60">{p.brand}</p></div></div></Td>
                <Td><span className="capitalize">{p.gender}</span> · {p.category?.name || p.shoeType}</Td>
                <Td><span className="font-semibold text-gold">{money(p.finalPrice)}</span>{p.discountPercent > 0 && <span className="ml-2 text-xs text-beige/50 line-through">{money(p.price)}</span>}</Td>
                <Td><StockBadge product={p} compact short /><p className="mt-1 text-xs text-beige/50">{p.availableQty} / {p.totalStock}</p></Td>
                <Td><button onClick={() => toggleActive(p)} title="Click to toggle visibility"><Pill kind={p.isActive ? 'active' : 'hidden'}>{p.isActive ? 'Active' : 'Hidden'}</Pill></button></Td>
                <Td className="text-right"><div className="flex justify-end gap-1">
                  <button onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10 hover:text-gold"><FiEdit2 /></button>
                  <button onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-red-500/20 hover:text-red-300"><FiTrash2 /></button></div></Td>
              </tr>
            ))}
          </tbody>
        </TableCard>
      )}

      <ProductFormModal open={editing !== undefined} product={editing || null} categories={categories} onClose={() => setEditing(undefined)} onSaved={() => { setEditing(undefined); load(); }} />
      <ConfirmDialog open={!!deleting} danger busy={busy} title="Delete product?" confirmLabel="Delete" message={`“${deleting?.name}” will be removed from the store, all carts and wishlists. Past orders keep their details.`} onConfirm={remove} onClose={() => setDeleting(null)} />
    </>
  );
}
