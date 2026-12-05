import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getErr } from '../services/api';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function Login() {
  useDocumentTitle('Login');
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return toast.error('Enter your email and password');
    setBusy(true);
    try { const u = await login(form.email, form.password); toast.success(`Welcome back, ${u.name.split(' ')[0]}!`); navigate(from, { replace: true }); }
    catch (err) { toast.error(getErr(err)); } finally { setBusy(false); }
  };

  return (
    <div className="section grid min-h-[70vh] place-items-center py-12">
      <motion.form initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} className="glass w-full max-w-md space-y-5 rounded-3xl p-8">
        <div className="text-center"><h1 className="text-3xl font-bold">Welcome <span className="gold-text">back</span></h1><p className="mt-1 text-sm text-beige/70">Log in to continue your shopping</p></div>
        <div><label htmlFor="email" className="label">Email</label><input id="email" type="email" autoComplete="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div><label htmlFor="password" className="label">Password</label><input id="password" type="password" autoComplete="current-password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Logging in…' : 'Log in'}</button>
        <p className="text-center text-sm text-beige/70">New to KV Footwear? <Link to="/register" state={{ from }} className="text-gold underline">Create an account</Link></p>
      </motion.form>
    </div>
  );
}
