import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiImage, FiX } from 'react-icons/fi';
import { Modal } from './ui';
import { adminApi } from '../../services/endpoints';
import { getErr, imgUrl } from '../../services/api';

const EMPTY = { name: '', brand: '', category: '', shoeType: '', description: '', price: '', discountPrice: '', availableQty: '', lowStockThreshold: 5, sizes: '', colors: '', isActive: true };
const SIZE_PRESETS = { men: '6,7,8,9,10,11', women: '4,5,6,7,8' };
const list = (v) => String(v).split(',').map((s) => s.trim()).filter(Boolean);

export default function ProductFormModal({ open, product, categories, onClose, onSaved }) {
  const editing = !!product;
  const [form, setForm] = useState(EMPTY);
  const [existing, setExisting] = useState([]);
  const [files, setFiles] = useState([]);
  const [urlText, setUrlText] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({}); setFiles([]); setUrlText('');
    if (product) {
      setForm({
        name: product.name, brand: product.brand, category: product.category?._id || product.category, shoeType: product.shoeType, description: product.description || '',
        price: product.price, discountPrice: product.discountPrice || '', availableQty: product.availableQty, lowStockThreshold: product.lowStockThreshold,
        sizes: product.sizes.join(','), colors: product.colors.join(','), isActive: product.isActive,
      });
      setExisting(product.images);
    } else { setForm(EMPTY); setExisting([]); }
  }, [open, product]);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  // Read the chosen files BEFORE clearing the input (clearing empties the live FileList), then check type + size.
  const addFiles = (fileList) => {
    const picked = Array.from(fileList || []);
    const good = [];
    picked.forEach((f) => {
      if (!/^image\/(jpe?g|png|webp)$/.test(f.type)) toast.error(`"${f.name}" is not a JPG, PNG or WEBP image`);
      else if (f.size > 5 * 1024 * 1024) toast.error(`"${f.name}" is bigger than 5 MB`);
      else good.push(f);
    });
    if (!good.length) return;
    setFiles((cur) => {
      const room = 6 - existing.length - cur.length;
      if (good.length > room) toast.error('You can have up to 6 images per product');
      return [...cur, ...good.slice(0, Math.max(room, 0))];
    });
    setErrors((x) => ({ ...x, images: undefined }));
  };

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };
  const cat = categories.find((c) => c._id === form.category);

  const pickCategory = (e) => {
    const c = categories.find((x) => x._id === e.target.value);
    setForm((f) => ({ ...f, category: e.target.value, shoeType: f.shoeType || c?.name || '', sizes: f.sizes || SIZE_PRESETS[c?.gender] || '' }));
    setErrors((x) => ({ ...x, category: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.brand.trim()) e.brand = 'Brand is required';
    if (!form.category) e.category = 'Choose a category';
    if (!form.shoeType.trim()) e.shoeType = 'Shoe type is required';
    if (!(Number(form.price) > 0)) e.price = 'Enter a price above 0';
    if (form.discountPrice !== '' && !(Number(form.discountPrice) > 0 && Number(form.discountPrice) < Number(form.price))) e.discountPrice = 'Must be less than the price';
    if (form.availableQty === '' || Number(form.availableQty) < 0 || !Number.isInteger(Number(form.availableQty))) e.availableQty = 'Whole number, 0 or more';
    if (!list(form.sizes).length || list(form.sizes).some((s) => !(Number(s) > 0))) e.sizes = 'Comma-separated numbers, e.g. 6,7,8';
    if (existing.length + files.length + list(urlText).length === 0) e.images = 'Add at least one image';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return toast.error('Please fix the highlighted fields');
    const fd = new FormData();
    ['name', 'brand', 'category', 'shoeType', 'description', 'price', 'discountPrice', 'availableQty', 'lowStockThreshold', 'sizes', 'colors'].forEach((k) => fd.append(k, form[k]));
    fd.append('isActive', form.isActive);
    fd.append('imageUrls', JSON.stringify(list(urlText)));
    if (editing) fd.append('existingImages', JSON.stringify(existing));
    files.forEach((f) => fd.append('images', f));
    setBusy(true);
    try {
      const { data } = editing ? await adminApi.updateProduct(product._id, fd) : await adminApi.createProduct(fd);
      toast.success(editing ? 'Product updated' : 'Product added');
      onSaved(data.product);
    } catch (err) { toast.error(getErr(err)); } finally { setBusy(false); }
  };

  const field = (k, label, props = {}) => (
    <div><label htmlFor={`pf-${k}`} className="label">{label}</label>
      <input id={`pf-${k}`} className={`input ${errors[k] ? '!border-red-400' : ''}`} value={form[k]} onChange={set(k)} aria-invalid={!!errors[k]} {...props} />
      {errors[k] && <p className="mt-1 text-xs text-red-300">{errors[k]}</p>}</div>
  );

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit product' : 'Add product'} wide>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">{field('name', 'Product name')}</div>
        {field('brand', 'Brand')}
        <div><label htmlFor="pf-category" className="label">Category</label>
          <select id="pf-category" value={form.category} onChange={pickCategory} className={`input ${errors.category ? '!border-red-400' : ''}`}>
            <option value="">Select…</option>
            {['men', 'women'].map((g) => <optgroup key={g} label={g === 'men' ? "Men's" : "Women's"}>{categories.filter((c) => c.gender === g).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</optgroup>)}
          </select>{errors.category && <p className="mt-1 text-xs text-red-300">{errors.category}</p>}</div>
        {field('shoeType', 'Shoe type', { placeholder: 'e.g. Sneakers' })}
        {field('price', 'Price (₹)', { type: 'number', min: 0 })}
        {field('discountPrice', 'Discount price (₹, optional)', { type: 'number', min: 0 })}
        {field('availableQty', editing ? 'Available quantity' : 'Opening stock', { type: 'number', min: 0 })}
        {field('lowStockThreshold', 'Low-stock alert at', { type: 'number', min: 0 })}
        {field('sizes', 'Sizes', { placeholder: cat ? SIZE_PRESETS[cat.gender] : '6,7,8,9' })}
        {field('colors', 'Colours (comma separated)', { placeholder: 'Brown, Black' })}
        <div className="sm:col-span-2"><label htmlFor="pf-desc" className="label">Description</label><textarea id="pf-desc" rows={3} className="input" value={form.description} onChange={set('description')} /></div>

        <div className="sm:col-span-2">
          <span className="label">Images <span className="font-normal text-beige/50">· {existing.length + files.length}/6 · JPG, PNG or WEBP, up to 5 MB each · the first one is the main photo</span></span>
          <div className="flex flex-wrap gap-3">
            {existing.map((src) => (
              <div key={src} className="relative h-20 w-20 overflow-hidden rounded-xl border border-white/10"><img src={imgUrl(src)} alt="" className="h-full w-full object-cover" />
                <button type="button" onClick={() => setExisting((l) => l.filter((x) => x !== src))} aria-label="Remove image" className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-xs"><FiX /></button></div>
            ))}
            {previews.map((src, i) => (
              <div key={src} className="relative h-20 w-20 overflow-hidden rounded-xl border border-gold/60"><img src={src} alt="" className="h-full w-full object-cover" />
                <button type="button" onClick={() => setFiles((l) => l.filter((_, k) => k !== i))} aria-label="Remove image" className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-xs"><FiX /></button></div>
            ))}
            <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-xl border border-dashed border-white/25 text-beige/70 transition hover:border-gold hover:text-gold focus-within:border-gold" title="Upload images"
              onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}>
              <FiImage size={22} />
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" aria-label="Upload product images" onChange={(e) => { const chosen = e.target.files; addFiles(chosen); e.target.value = ''; }} />
            </label>
          </div>
          <input className="input mt-3" placeholder="…or paste image URLs, comma separated" value={urlText} onChange={(e) => setUrlText(e.target.value)} aria-label="Image URLs" />
          {errors.images && <p className="mt-1 text-xs text-red-300">{errors.images}</p>}
        </div>

        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="accent-gold" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} /> Visible in the store</label>
        <div className="flex justify-end gap-3 sm:col-span-2"><button type="button" onClick={onClose} className="btn-ghost !py-2.5">Cancel</button><button disabled={busy} className="btn-primary !py-2.5">{busy ? 'Saving…' : editing ? 'Save changes' : 'Add product'}</button></div>
      </form>
    </Modal>
  );
}
