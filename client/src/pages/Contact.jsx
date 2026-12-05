import { useState } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiMail, FiMapPin, FiPhone, FiSend } from 'react-icons/fi';
import { FaFacebookF, FaInstagram, FaXTwitter, FaYoutube } from 'react-icons/fa6';
import { contactApi } from '../services/endpoints';
import { getErr } from '../services/api';
import useDocumentTitle from '../hooks/useDocumentTitle';

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '' };

export default function Contact() {
  useDocumentTitle('Contact');
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); };

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!form.name.trim()) err.name = 'Please enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) err.email = 'Enter a valid email address';
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) err.phone = 'Enter a valid 10-digit mobile number';
    if (!form.subject.trim()) err.subject = 'Please add a subject';
    if (form.message.trim().length < 10) err.message = 'Message should be at least 10 characters';
    setErrors(err);
    if (Object.keys(err).length) return toast.error('Please fix the highlighted fields');
    setBusy(true);
    try { const { data } = await contactApi.send({ ...form, phone: form.phone || undefined }); toast.success(data.message); setForm(EMPTY); }
    catch (e2) { toast.error(getErr(e2)); } finally { setBusy(false); }
  };

  const input = (k, label, type = 'text', span = '') => (
    <div className={span}><label htmlFor={`c-${k}`} className="label">{label}</label>
      <input id={`c-${k}`} type={type} value={form[k]} onChange={set(k)} className={`input ${errors[k] ? '!border-red-400' : ''}`} aria-invalid={!!errors[k]} />
      {errors[k] && <p className="mt-1 text-xs text-red-300">{errors[k]}</p>}</div>
  );

  return (
    <div className="section py-14">
      <div className="mb-12 text-center"><h1 className="text-4xl font-bold sm:text-5xl">Get in <span className="gold-text">touch</span></h1><p className="mx-auto mt-3 max-w-xl text-beige/75">Questions about an order, sizing or anything else? We would love to hear from you.</p></div>
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <motion.form initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} noValidate className="glass grid gap-5 rounded-3xl p-8 sm:grid-cols-2">
          {input('name', 'Name')}{input('email', 'Email', 'email')}{input('phone', 'Phone (optional)', 'tel')}{input('subject', 'Subject')}
          <div className="sm:col-span-2"><label htmlFor="c-message" className="label">Message</label>
            <textarea id="c-message" rows={6} maxLength={3000} value={form.message} onChange={set('message')} className={`input ${errors.message ? '!border-red-400' : ''}`} aria-invalid={!!errors.message} />
            {errors.message && <p className="mt-1 text-xs text-red-300">{errors.message}</p>}</div>
          <div className="sm:col-span-2"><button disabled={busy} className="btn-primary w-full sm:w-auto"><FiSend /> {busy ? 'Sending…' : 'Send message'}</button></div>
        </motion.form>

        <motion.aside initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
          {[[FiMail, 'Email', 'support@kvfootwear.com'], [FiPhone, 'Phone', '+91 98765 43210'], [FiMapPin, 'Store address', 'KV Footwear Store, Main Road, Coimbatore, Tamil Nadu 641001 (placeholder)']].map(([Icon, t, d]) => (
            <div key={t} className="glass flex gap-4 rounded-2xl p-5"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gold/15 text-xl text-gold"><Icon /></span><div><p className="font-semibold">{t}</p><p className="text-sm text-beige/70">{d}</p></div></div>
          ))}
          <div className="glass rounded-2xl p-5"><p className="mb-3 font-semibold">Follow us</p>
            <div className="flex gap-3">{[[FaInstagram, 'Instagram', 'https://instagram.com'], [FaFacebookF, 'Facebook', 'https://facebook.com'], [FaXTwitter, 'X', 'https://x.com'], [FaYoutube, 'YouTube', 'https://youtube.com']].map(([Icon, l, href]) => (
              <a key={l} href={href} target="_blank" rel="noreferrer" aria-label={l} className="grid h-10 w-10 place-items-center rounded-full border border-white/15 transition hover:-translate-y-1 hover:border-gold hover:bg-gold hover:text-choc-900"><Icon /></a>))}</div></div>
        </motion.aside>
      </div>
    </div>
  );
}
