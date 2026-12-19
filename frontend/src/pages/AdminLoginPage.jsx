import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, ShieldCheck } from 'lucide-react';
import { Input } from '../components/ui/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { getCurrentProfile, signIn, signOut } from '../services/auth.js';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  async function submit({ email, password }) {
    setError('');
    try {
      if (!isSupabaseConfigured) throw new Error('Supabase is not configured. Add the project URL and anon key to .env.');
      await signIn(email, password);
      const { user, profile } = await getCurrentProfile();
      if (!user || profile?.role !== 'admin') {
        await signOut();
        await refreshProfile();
        setError('This account does not have administrator access. Use your EstateHub user login instead.');
        return;
      }
      await refreshProfile();
      navigate('/admin/dashboard', { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    }
  }

  return <main className="min-h-screen bg-navy px-5 py-12 text-charcoal">
    <div className="mx-auto grid min-h-[calc(100vh-6rem)] max-w-5xl items-center gap-10 md:grid-cols-[1fr_.85fr]">
      <section className="hidden text-white md:block">
        <div className="inline-flex rounded-2xl bg-white/10 p-4 text-gold"><ShieldCheck size={30} /></div>
        <p className="mt-8 text-xs font-bold uppercase tracking-[.2em] text-gold">EstateHub control room</p>
        <h1 className="mt-3 max-w-lg font-display text-5xl font-extrabold leading-tight">A trusted marketplace starts with careful review.</h1>
        <p className="mt-5 max-w-md text-sm leading-6 text-white/70">Sign in with an administrator account provisioned in the EstateHub database.</p>
      </section>
      <section className="mx-auto w-full max-w-md rounded-[28px] bg-white p-7 shadow-popover sm:p-9">
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-muted"><ArrowLeft size={14} />Return to EstateHub</Link>
        <span className="mt-8 inline-flex rounded-xl bg-gold/15 p-3 text-navy"><KeyRound size={21} /></span>
        <p className="eyebrow mt-6">RESTRICTED ACCESS</p>
        <h2 className="mt-2 font-display text-3xl font-extrabold text-navy">Administrator sign in</h2>
        <p className="mt-2 text-sm text-muted">Admin access is assigned by an existing administrator or through the secure Supabase provisioning process. There is no public admin signup.</p>
        <form onSubmit={handleSubmit(submit)} className="mt-7 space-y-4">
          <Input label="Admin email" type="email" autoComplete="username" placeholder="admin@example.com" {...register('email', { required: 'Enter your email' })} error={errors.email?.message} />
          <Input label="Password" type="password" autoComplete="current-password" placeholder="Your password" {...register('password', { required: 'Enter your password' })} error={errors.password?.message} />
          {error && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-xs leading-5 text-danger">{error}</p>}
          <button disabled={isSubmitting} className="w-full rounded-xl bg-navy py-3.5 text-sm font-bold text-white transition hover:bg-navy/90 disabled:opacity-60">{isSubmitting ? 'Verifying access…' : 'Sign in securely'}</button>
        </form>
        <p className="mt-5 text-center text-xs text-muted">Looking for your user account? <Link to="/login" className="font-bold text-navy">Go to user login</Link></p>
      </section>
    </div>
  </main>;
}
