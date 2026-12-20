import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, requireSupabase } from '../lib/supabase.js';

const AuthContext = createContext(null);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getLocalFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem('estatehub-favorites') || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState(getLocalFavorites);

  const refreshProfile = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return null;
    }

    const client = requireSupabase();
    const { data: { user: currentUser }, error: authError } = await client.auth.getUser();
    if (authError) throw new Error(authError.message);
    setUser(currentUser);
    if (!currentUser) {
      setProfile(null);
      setLoading(false);
      return null;
    }

    const { data, error } = await client.from('profiles')
      .select('id, full_name, role, phone, avatar_url')
      .eq('id', currentUser.id)
      .single();
    if (error) throw new Error(error.message);
    setProfile(data);
    setLoading(false);
    return data;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    const client = requireSupabase();

    client.auth.getSession().then(({ data, error }) => {
      if (error) throw new Error(error.message);
      if (!active) return;
      const currentUser = data.session?.user || null;
      setUser(currentUser);
      if (!currentUser) {
        setProfile(null);
        setLoading(false);
        return;
      }
      client.from('profiles').select('id, full_name, role, phone, avatar_url')
        .eq('id', currentUser.id).single()
        .then(({ data: nextProfile, error: profileError }) => {
          if (!active) return;
          if (profileError) {
            setProfile(null);
            setLoading(false);
            return;
          }
          setProfile(nextProfile);
          setLoading(false);
        });
    }).catch(() => {
      if (active) {
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });

    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setIsPasswordRecovery(true);
      if (event === 'USER_UPDATED' || event === 'SIGNED_OUT') setIsPasswordRecovery(false);
      const currentUser = session?.user || null;
      setUser(currentUser);
      if (!currentUser) {
        setProfile(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      queueMicrotask(() => {
        client.from('profiles').select('id, full_name, role, phone, avatar_url')
          .eq('id', currentUser.id).single()
          .then(({ data: nextProfile, error }) => {
            if (!active) return;
            setProfile(error ? null : nextProfile);
            setLoading(false);
          });
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!user || !isSupabaseConfigured) {
      setFavoriteIds(getLocalFavorites());
      return () => { active = false; };
    }
    requireSupabase().from('favorites').select('property_id').eq('user_id', user.id)
      .then(({ data, error }) => {
        if (!active) return;
        if (!error) setFavoriteIds((data || []).map(row => row.property_id));
      });
    return () => { active = false; };
  }, [user?.id]);

  const toggleFavorite = useCallback(async propertyId => {
    const alreadySaved = favoriteIds.includes(propertyId);
    if (!user || !uuidPattern.test(propertyId)) {
      const next = alreadySaved ? favoriteIds.filter(id => id !== propertyId) : [...favoriteIds, propertyId];
      setFavoriteIds(next);
      localStorage.setItem('estatehub-favorites', JSON.stringify(next));
      return { localOnly: true };
    }
    const client = requireSupabase();
    const result = alreadySaved
      ? await client.from('favorites').delete().eq('user_id', user.id).eq('property_id', propertyId)
      : await client.from('favorites').insert({ user_id: user.id, property_id: propertyId });
    if (result.error) throw new Error(result.error.message);
    setFavoriteIds(current => alreadySaved
      ? current.filter(id => id !== propertyId)
      : current.includes(propertyId) ? current : [...current, propertyId]);
    return { localOnly: false };
  }, [favoriteIds, user]);

  const value = useMemo(() => ({
    user,
    profile,
    role: profile?.role || null,
    isPasswordRecovery,
    loading,
    refreshProfile,
    favoriteIds,
    toggleFavorite,
  }), [user, profile, isPasswordRecovery, loading, refreshProfile, favoriteIds, toggleFavorite]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
