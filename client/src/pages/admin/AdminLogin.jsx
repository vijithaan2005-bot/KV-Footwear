import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiLock } from 'react-icons/fi';
import Logo from '../../components/ui/Logo';
import CrystalBackground from '../../components/layout/CrystalBackground';
import { useAuth } from '../../context/AuthContext';
import { getErr } from '../../services/api';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function AdminLogin() {
  useDocumentTitle('Admin login');
  const { user, adminLogin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  if (user?.role === 'admin') return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return toast.error('Enter your admin email and password');
    setBusy(true);
    try { await adminLogin(form.email, form.password); toast.success('Welcome back'); navigate('/admin', { replace: true }); }
    catch (err) { toast.error(getErr(err)); } finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-screen place-items-center px-4 py-12">
      <CrystalBackground density="subtle" />
      <motion.form initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} className="glass relative z-10 w-full max-w-md space-y-5 rounded-3xl p-8">
        <div className="flex justify-center"><Logo size="lg" /></div>
        <div className="text-center"><h1 className="flex items-center justify-center gap-2 text-2xl font-bold"><FiLock className="text-gold" /> Admin sign in</h1><p className="mt-1 text-sm text-beige/70">Authorised staff only</p></div>
        <div><label htmlFor="a-email" className="label">Email</label><input id="a-email" type="email" autoComplete="username" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div><label htmlFor="a-pass" className="label">Password</label><input id="a-pass" type="password" autoComplete="current-password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link to="/" className="block text-center text-sm text-beige/60 hover:text-gold">← Back to store</Link>
      </motion.form>
    </div>
  );
}
