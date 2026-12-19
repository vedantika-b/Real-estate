import { requireSupabase } from '../lib/supabase.js';

export function getDashboardPath(role) {
  if (role === 'admin') return '/admin/dashboard';
  return ['seller', 'agent'].includes(role) ? `/dashboard/${role}` : '/dashboard/buyer';
}

export async function signIn(email, password) {
  const { data, error } = await requireSupabase().auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data;
}

export async function signUp({ name, email, password, role }) {
  const accountRole = ['seller', 'agent'].includes(role) ? role : 'buyer';
  const { data, error } = await requireSupabase().auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name, role: accountRole },
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function requestPasswordReset(email) {
  const { error } = await requireSupabase().auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw new Error(error.message);
}

export async function updatePassword(password) {
  const { data, error } = await requireSupabase().auth.updateUser({ password });
  if (error) throw new Error(error.message);
  return data;
}

export async function getCurrentProfile() {
  const client = requireSupabase();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError) throw new Error(authError.message);
  if (!user) return { user: null, profile: null };
  const { data: profile, error } = await client.from('profiles')
    .select('id, full_name, role, phone, avatar_url')
    .eq('id', user.id).single();
  if (error) throw new Error(error.message);
  return { user, profile };
}

export async function signOut() {
  const { error } = await requireSupabase().auth.signOut();
  if (error) throw new Error(error.message);
}
