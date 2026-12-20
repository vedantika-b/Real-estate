import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, House, ShieldCheck } from 'lucide-react';
import { getDashboardPath, signIn, signUp, requestPasswordReset, getCurrentProfile } from '../services/auth.js';
import { useAuth } from '../context/AuthContext.jsx';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { Input } from '../components/ui/index.js';

function getSafeRedirect(value) {
  if (!value?.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null;
  const candidate = new URL(value, window.location.origin);
  return candidate.origin === window.location.origin ? `${candidate.pathname}${candidate.search}${candidate.hash}` : null;
}

export default function AccountPage() {
  const [search] = useSearchParams();
  const [mode, setMode] = useState(() => search.get('mode') === 'register' ? 'register' : 'login');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();
  const { user, role, isPasswordRecovery } = useAuth();
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ defaultValues: { role: 'buyer' } });

  useEffect(() => {
    if (user) {
      const destination = isPasswordRecovery ? '/reset-password' : getSafeRedirect(search.get('redirect')) || getDashboardPath(role);
      navigate(destination, { replace: true });
    }
  }, [user, role, isPasswordRecovery, navigate, search]);

  async function submit(values) {
    setError('');
    setNotice('');
    try {
      if (!isSupabaseConfigured) throw new Error('Supabase is not configured. Add your project URL and anon key to .env.');
      if (mode === 'forgot') {
        await requestPasswordReset(values.email);
        setNotice('If an account exists for this email, a password reset link is on its way.');
        return;
      }
      if (mode === 'register') {
        const result = await signUp(values);
        if (!result.session) {
          setNotice('Your account was created. Check your email to verify your address before signing in.');
          setMode('login');
          return;
        }
      } else {
        await signIn(values.email, values.password);
      }
      const { profile } = await getCurrentProfile();
      navigate(getSafeRedirect(search.get('redirect')) || getDashboardPath(profile?.role), { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const title = mode === 'forgot' ? 'Reset your password' : mode === 'login' ? 'Good to see you.' : 'Make yourself at home.';

  return <div className="mx-auto grid min-h-[650px] max-w-[1040px] items-center gap-10 px-5 py-12 md:grid-cols-2">
    <div className="hidden rounded-[28px] bg-gold/10 p-10 md:block">
      <span className="inline-flex rounded-2xl bg-white p-3 text-navy"><House size={24} /></span>
      <p className="eyebrow mt-8">A place to come back to</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight">Your home search,<br />all in one place.</h1>
      <p className="mt-4 max-w-sm text-sm leading-6 text-muted">Save homes you love, keep track of your enquiries and pick up where you left off.</p>
      <div className="mt-10 flex items-center gap-2 text-xs font-semibold text-success"><ShieldCheck size={16} />Your details stay yours.</div>
    </div>
    <div className="mx-auto w-full max-w-md rounded-[28px] bg-white p-7 shadow-soft sm:p-9">
      <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold text-muted"><ArrowLeft size={14} />Back to EstateHub</Link>
      <p className="eyebrow mt-8">{mode === 'login' ? 'WELCOME BACK' : mode === 'register' ? 'JOIN ESTATEHUB' : 'ACCOUNT RECOVERY'}</p>
      <h2 className="mt-2 font-display text-3xl font-extrabold">{title}</h2>
      <p className="mt-2 text-sm text-muted">
        {mode === 'login' ? 'Sign in to continue your home search.' : mode === 'register' ? 'Create an account to save homes and manage listings.' : 'We will email you a secure password reset link.'}
      </p>
      <form onSubmit={handleSubmit(submit)} className="mt-7 space-y-4">
        {mode === 'register' && <>
          <Input label="Full name" {...register('name', { required: 'Enter your name', minLength: { value: 2, message: 'Name must be at least 2 characters' } })} error={errors.name?.message} placeholder="Your name" autoComplete="name" />
          <label className="block text-xs font-semibold text-charcoal">Account type
            <select {...register('role')} className="mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm text-charcoal outline-none focus:border-navy">
              <option value="buyer">Buyer</option><option value="seller">Seller</option><option value="agent">Agent</option>
            </select>
          </label>
        </>}
        <Input label="Email address" type="email" {...register('email', { required: 'Enter your email', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' } })} error={errors.email?.message} placeholder="you@example.com" autoComplete="email" />
        {mode !== 'forgot' && <Input label="Password" type="password" {...register('password', { required: 'Enter your password', minLength: { value: mode === 'login' ? 1 : 8, message: mode === 'login' ? 'Enter your password' : 'Use at least 8 characters' } })} error={errors.password?.message} placeholder={mode === 'login' ? 'Your password' : 'At least 8 characters'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />}
        {error && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-xs text-danger">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-success-soft p-3 text-xs text-success">{notice}</p>}
        <button disabled={isSubmitting} className="w-full rounded-xl bg-gold py-3.5 text-sm font-bold text-navy transition hover:bg-gold/90 disabled:opacity-60">
          {isSubmitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : 'Send reset link'}
        </button>
      </form>
      {mode === 'login' && <button type="button" onClick={() => { setError(''); setNotice(''); setMode('forgot'); }} className="mt-4 w-full text-center text-xs font-semibold text-navy">Forgot password?</button>}
      <p className="mt-5 text-center text-xs text-muted">
        {mode === 'login' ? 'New to EstateHub?' : mode === 'register' ? 'Already have an account?' : 'Remember your password?'}{' '}
        <button type="button" onClick={() => { setError(''); setNotice(''); setMode(mode === 'login' ? 'register' : 'login'); }} className="font-bold text-navy">
          {mode === 'login' ? 'Create an account' : 'Sign in'}
        </button>
      </p>
      <p className="mt-4 text-center text-xs text-muted">EstateHub administrator? <Link to="/admin/login" className="font-bold text-navy">Admin sign in</Link></p>
      <p className="mt-6 text-center text-[10px] leading-5 text-muted">By continuing, you agree to EstateHub's Terms of Use and Privacy Policy.</p>
    </div>
  </div>;
}
