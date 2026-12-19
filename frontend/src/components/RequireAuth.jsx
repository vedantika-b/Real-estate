import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader } from './ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { getDashboardPath } from '../services/auth.js';

export default function RequireAuth({ children, roles }) {
  const { user, role, loading, refreshProfile } = useAuth();
  const location = useLocation();
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!user || !isSupabaseConfigured) {
      setChecked(true);
      return () => { active = false; };
    }
    setChecked(false);
    refreshProfile()
      .catch(refreshError => { if (active) setError(refreshError.message); })
      .finally(() => { if (active) setChecked(true); });
    return () => { active = false; };
  }, [user?.id, refreshProfile]);

  if (!isSupabaseConfigured) {
    return <GuardMessage message="Connect Supabase to sign in and access this page." />;
  }
  if (loading || !checked) return <div className="flex justify-center py-24"><Loader label="Checking your account…" /></div>;
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(`${location.pathname}${location.search}`)}`} replace />;
  if (error) return <GuardMessage message={error} />;
  if (roles && !roles.includes(role)) {
    return <Navigate to={getDashboardPath(role)} replace />;
  }
  return children;
}

function GuardMessage({ message }) {
  return <div className="mx-auto max-w-xl px-5 py-20 text-center">
    <h1 className="font-display text-2xl font-extrabold text-navy">Access unavailable</h1>
    <p role="alert" className="mt-3 text-sm text-muted">{message}</p>
    <Link to="/" className="mt-6 inline-flex rounded-full bg-gold px-5 py-3 text-sm font-bold text-navy">Return to EstateHub</Link>
  </div>;
}
