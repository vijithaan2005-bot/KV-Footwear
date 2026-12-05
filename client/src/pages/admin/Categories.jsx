import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiEdit2, FiPlus, FiTrash2, FiX } from 'react-icons/fi';
import { ConfirmDialog, Empty, PageHeader, Pill } from '../../components/admin/ui';
import Spinner from '../../components/ui/Spinner';
import { adminApi } from '../../services/endpoints';
import { getErr } from '../../services/api';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function Categories() {
  useDocumentTitle('Admin · Categories');
  const [cats, setCats] = useState(null);
  const [form, setForm] = useState({ name: '', gender: 'men' });
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => adminApi.categories().then((r) => setCats(r.data.categories)).catch((e) => toast.error(getErr(e))), []);
  useEffect(() => { load(); }, [load]);

  const add = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Enter a category name');
    try { await adminApi.createCategory(form); toast.success('Category added'); setForm({ ...form, name: '' }); load(); } catch (err) { toast.error(getErr(err)); }
  };
  const saveName = async (c) => {
    if (!editName.trim()) return toast.error('Name cannot be empty');
    try { await adminApi.updateCategory(c._id, { name: editName }); toast.success('Category renamed'); setEditId(null); load(); } catch (err) { toast.error(getErr(err)); }
  };
  const toggle = async (c) => { try { await adminApi.updateCategory(c._id, { isActive: !c.isActive }); load(); } catch (err) { toast.error(getErr(err)); } };
  const remove = async () => {
    setBusy(true);
    try { await adminApi.deleteCategory(deleting._id); toast.success('Category deleted'); setDeleting(null); load(); } catch (err) { toast.error(getErr(err)); setDeleting(null); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Categories" subtitle="Organise the Men's and Women's collections" />
      <form onSubmit={add} className="glass mb-6 flex flex-wrap items-end gap-3 rounded-3xl p-5">
        <div className="min-w-[200px] flex-1"><label htmlFor="cat-name" className="label">New category</label><input id="cat-name" className="input" placeholder="e.g. Loafers" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div><label htmlFor="cat-gender" className="label">Collection</label><select id="cat-gender" className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option value="men">Men</option><option value="women">Women</option></select></div>
        <button className="btn-primary"><FiPlus /> Add category</button>
      </form>

      {!cats ? <Spinner /> : cats.length === 0 ? <Empty text="No categories yet." /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          {['men', 'women'].map((g) => (
            <section key={g} className="glass rounded-3xl p-5">
              <h2 className="mb-4 text-xl font-bold">{g === 'men' ? "Men's collection" : "Women's collection"}</h2>
              <ul className="space-y-2">
                {cats.filter((c) => c.gender === g).map((c) => (
                  <li key={c._id} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3">
                    {editId === c._id ? (
                      <input autoFocus className="input !py-1.5" value={editName} onChange={(e) => setEditName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveName(c)} aria-label="Category name" />
                    ) : (<div className="min-w-0 flex-1"><p className="font-semibold">{c.name}</p><p className="text-xs text-beige/60">{c.productCount} product{c.productCount === 1 ? '' : 's'}</p></div>)}
                    {editId === c._id ? (<><button onClick={() => saveName(c)} aria-label="Save" className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10 hover:text-emerald-300"><FiCheck /></button><button onClick={() => setEditId(null)} aria-label="Cancel" className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10"><FiX /></button></>) : (
                      <>
                        <button onClick={() => toggle(c)} title="Toggle visibility"><Pill kind={c.isActive ? 'active' : 'hidden'}>{c.isActive ? 'Active' : 'Hidden'}</Pill></button>
                        <button onClick={() => { setEditId(c._id); setEditName(c.name); }} aria-label={`Rename ${c.name}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10 hover:text-gold"><FiEdit2 /></button>
                        <button onClick={() => setDeleting(c)} aria-label={`Delete ${c.name}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-red-500/20 hover:text-red-300"><FiTrash2 /></button>
                      </>)}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <ConfirmDialog open={!!deleting} danger busy={busy} title="Delete category?" confirmLabel="Delete" message={deleting?.productCount ? `“${deleting?.name}” still has ${deleting.productCount} product(s). Move or delete them first.` : `Delete “${deleting?.name}”?`} onConfirm={remove} onClose={() => setDeleting(null)} />
    </>
  );
}
