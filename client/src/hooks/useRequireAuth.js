import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

/** Returns a function: call it before an action that needs login. It redirects guests and returns false. */
export default function useRequireAuth() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  return useCallback(
    (message = 'Please log in to continue') => {
      if (user) return true;
      toast(message, { icon: '🔒' });
      navigate('/login', { state: { from: location.pathname + location.search } });
      return false;
    },
    [user, navigate, location]
  );
}
