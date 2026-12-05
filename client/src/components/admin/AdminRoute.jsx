import { Link, Navigate, useLocation } from 'react-router-dom';
import { FiShield } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import Spinner from '../ui/Spinner';

/** Authentication (must be logged in) + authorisation (must have role "admin"). The API enforces the same rules server-side. */
export default function AdminRoute({ children }) {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner full />;
  if (!user) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  if (user.role !== 'admin') {
    return (
      <div className="grid min-h-screen place-items-center px-4 text-center">
        <div className="glass max-w-md rounded-3xl p-10">
          <FiShield className="mx-auto mb-4 text-5xl text-gold" />
          <h1 className="text-2xl font-bold">Admins only</h1>
          <p className="mt-2 text-beige/70">You are signed in as {user.email}, which does not have admin access.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button onClick={logout} className="btn-primary">Switch account</button>
            <Link to="/" className="btn-ghost">Back to store</Link>
          </div>
        </div>
      </div>
    );
  }
  return children;
}
