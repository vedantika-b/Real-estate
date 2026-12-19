import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Input } from '../components/ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { isSupabaseConfigured, requireSupabase } from '../lib/supabase.js';
import { getDashboardPath, updatePassword } from '../services/auth.js';

export default function ResetPasswordPage() {
  const { user, role, loading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();
  const password = watch('password');

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    const { data: { subscription } } = requireSupabase().auth.onAuthStateChange(event => {
      if (event === 'PASSWORD_RECOVERY') setError('');
    });
    return () => subscription.unsubscribe();
  }, []);

  async function submit(values) {
    setError('');
    try {
      await updatePassword(values.password);
      setDone(true);
      window.setTimeout(() => navigate(user ? getDashboardPath(role) : '/login', { replace: true }), 1400);
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  return <div className="mx-auto flex min-h-[70vh] max-w-lg items-center px-5 py-12">
    <section className="w-full rounded-[28px] bg-white p-7 shadow-soft sm:p-9">
      <Link to="/login" className="inline-flex items-center gap-2 text-xs font-bold text-muted"><ArrowLeft size={14} />Back to sign in</Link>
      <p className="eyebrow mt-8">ACCOUNT RECOVERY</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-navy">Choose a new password</h1>
      <p className="mt-2 text-sm text-muted">Use at least eight characters for your new password.</p>
      {!isSupabaseConfigured && <p role="alert" className="mt-5 rounded-lg bg-warning-soft p-3 text-xs text-warning">Supabase is not configured. Add the project URL and anon key to .env.</p>}
      {!loading && !user && isSupabaseConfigured && <p role="alert" className="mt-5 rounded-lg bg-warning-soft p-3 text-xs text-warning">Open this page from the password reset link sent to your email.</p>}
      {done
        ? <p role="status" className="mt-6 flex items-center gap-2 rounded-lg bg-success-soft p-3 text-sm text-success"><CheckCircle2 size={17} />Password updated. Redirecting…</p>
        : <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4">
          <Input label="New password" type="password" autoComplete="new-password" {...register('password', { required: 'Enter a new password', minLength: { value: 8, message: 'Use at least 8 characters' } })} error={errors.password?.message} />
          <Input label="Confirm new password" type="password" autoComplete="new-password" {...register('confirmPassword', { required: 'Confirm your new password', validate: value => value === password || 'Passwords do not match' })} error={errors.confirmPassword?.message} />
          {error && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-xs text-danger">{error}</p>}
          <button disabled={isSubmitting || !user || !isSupabaseConfigured} className="w-full rounded-xl bg-gold py-3.5 text-sm font-bold text-navy disabled:opacity-60">{isSubmitting ? 'Updating…' : 'Update password'}</button>
        </form>}
    </section>
  </div>;
}
