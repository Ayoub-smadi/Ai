import { createClient, type Session, type User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const url = import.meta.env.VITE_SUPABASE_URL || import.meta.env.SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.SUPABASE_ANON_KEY;
export const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || 'smadiayoub1@gmail.com').trim().toLowerCase();
export const supabase = url && anonKey
  ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

export type AppAuthContextValue = { user: User | null; session: Session | null; isLoaded: boolean; isSignedIn: boolean; signOut: (options?: { redirectUrl?: string }) => Promise<void> };
const AuthContext = createContext<AppAuthContextValue>({ user: null, session: null, isLoaded: false, isSignedIn: false, signOut: async () => undefined });

export function SupabaseAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  useEffect(() => {
    if (!supabase) { setIsLoaded(true); return; }
    void supabase.auth.getSession().then(({ data }) => { setSession(data.session); setIsLoaded(true); });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);
  const value = useMemo(() => ({
    user: session?.user ?? null, session, isLoaded, isSignedIn: Boolean(session?.user),
    signOut: async ({ redirectUrl }: { redirectUrl?: string } = {}) => { if (supabase) await supabase.auth.signOut(); if (redirectUrl) window.location.assign(redirectUrl); },
  }), [session, isLoaded]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }
export function useUser() { const auth = useAuth(); return { user: auth.user, isLoaded: auth.isLoaded }; }
export function isAdminUser(user: User | null): boolean { return Boolean(user?.email && user.email.trim().toLowerCase() === adminEmail); }
export function getCurrentAccessToken(): Promise<string | null> { return supabase?.auth.getSession().then(({ data }) => data.session?.access_token ?? null) ?? Promise.resolve(null); }

export async function signInWithGoogle(nextPath = '/') {
  if (!supabase) throw new Error('Supabase غير مهيأ بعد.');
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}${nextPath}` } });
  if (error) throw error;
}

export async function uploadImageToSupabase(dataUrl: string, path: string): Promise<string> {
  if (!supabase) throw new Error('Supabase غير مهيأ بعد.');
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const contentType = blob.type.toLowerCase();
  const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);
  if (!allowedImageTypes.has(contentType)) {
    throw new Error('صيغة الصورة غير مدعومة. استخدم JPEG أو PNG أو WebP أو GIF أو AVIF.');
  }
  const bucket = supabase.storage.from('site-images');
  const { error } = await bucket.upload(path, blob, { contentType, upsert: true, cacheControl: '3600' });
  if (error) {
    if (/row.level security|security policy|not authorized/i.test(error.message)) {
      throw new Error('رفض Supabase رفع الصورة. شغّل سياسات التخزين المرفقة للمشرف على bucket site-images، وتأكد من تطابق بريد المشرف.');
    }
    throw error;
  }
  const { data } = bucket.getPublicUrl(path);
  return data.publicUrl;
}
