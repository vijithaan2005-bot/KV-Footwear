import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getErr } from '../services/api';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function Register() {
  useDocumentTitle('Create account');
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={from} replace />;

  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); };

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!form.name.trim()) err.name = 'Name is required';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) err.email = 'Enter a valid email';
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) err.phone = 'Enter a valid 10-digit mobile number';
    if (form.password.length < 6) err.password = 'Password must be at least 6 characters';
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    try { const u = await register({ ...form, phone: form.phone || undefined }); toast.success(`Welcome to KV Footwear, ${u.name.split(' ')[0]}!`); navigate(from, { replace: true }); }
    catch (e2) { toast.error(getErr(e2)); } finally { setBusy(false); }
  };

  const field = (k, label, type = 'text', extra = {}) => (
    <div><label htmlFor={k} className="label">{label}</label><input id={k} type={type} className={`input ${errors[k] ? '!border-red-400' : ''}`} value={form[k]} onChange={set(k)} {...extra} />{errors[k] && <p className="mt-1 text-xs text-red-300">{errors[k]}</p>}</div>
  );

  return (
    <div className="section grid min-h-[70vh] place-items-center py-12">
      <motion.form initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} noValidate className="glass w-full max-w-md space-y-5 rounded-3xl p-8">
        <div className="text-center"><h1 className="text-3xl font-bold">Create your <span className="gold-text">account</span></h1><p className="mt-1 text-sm text-beige/70">Save favourites, track orders, check out faster</p></div>
        {field('name', 'Full name', 'text', { autoComplete: 'name' })}
        {field('email', 'Email', 'email', { autoComplete: 'email' })}
        {field('phone', 'Phone (optional)', 'tel', { autoComplete: 'tel', inputMode: 'numeric' })}
        {field('password', 'Password', 'password', { autoComplete: 'new-password' })}
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Creating account…' : 'Sign up'}</button>
        <p className="text-center text-sm text-beige/70">Already have an account? <Link to="/login" state={{ from }} className="text-gold underline">Log in</Link></p>
      </motion.form>
    </div>
  );
}
