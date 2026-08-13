import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const registryKey = '__CARNES_SUPABASE_SINGLETON__';

export const supabaseConfigured = Boolean(url && anonKey);
const registry = globalThis[registryKey] || (globalThis[registryKey] = {
  client: null, authInitialization: null, sessionRead: null, refreshInFlight: null,
  session: null, subscription: null, callback: null,
});

export const supabase = supabaseConfigured ? (registry.client || (registry.client = createClient(url, anonKey))) : null;
if (supabase && import.meta.env.DEV && !registry.clientCreatedLogged) {
  registry.clientCreatedLogged = true;
  console.debug('[auth] client-created');
}

function markSession(session) { registry.session = session || null; return registry.session; }

function readSession() {
  if (!supabase) return Promise.resolve(null);
  if (registry.sessionRead) return registry.sessionRead;
  const started = performance.now();
  registry.sessionRead = supabase.auth.getSession().then(({ data, error }) => {
    if (error) throw error;
    const session = markSession(data.session);
    if (import.meta.env.DEV) console.debug(`[auth] session ${Math.round(performance.now() - started)}ms`, session ? 'valid' : 'none');
    return session;
  }).finally(() => { registry.sessionRead = null; });
  return registry.sessionRead;
}

export function initializeAuth(onSessionChange) {
  if (!supabase) return Promise.resolve(null);
  if (typeof onSessionChange === 'function') registry.callback = onSessionChange;
  if (!registry.authInitialization) {
    const started = performance.now();
    registry.authInitialization = (async () => {
      if (!registry.subscription) {
        const { data } = supabase.auth.onAuthStateChange((event, session) => {
          markSession(session);
          if (import.meta.env.DEV) console.debug(`[auth] state ${event}`);
          registry.callback?.(session, event);
        });
        registry.subscription = data.subscription;
      }
      return readSession();
    })().then((session) => {
      if (import.meta.env.DEV) console.debug(`[auth] initialization ${Math.round(performance.now() - started)}ms`);
      return session;
    });
  }
  return registry.authInitialization;
}

export function setAuthSession(session, event = 'SIGNED_IN') {
  const nextSession = markSession(session);
  registry.callback?.(nextSession, event);
  return nextSession;
}

export async function getAuthSession() {
  if (!supabase) return null;
  await initializeAuth();
  return readSession();
}

export async function recoverAuthSession() {
  if (!supabase) return null;
  if (!registry.refreshInFlight) {
    registry.refreshInFlight = supabase.auth.refreshSession().then(({ data, error }) => {
      if (error || !data.session) return null;
      return markSession(data.session);
    }).finally(() => { registry.refreshInFlight = null; });
  }
  return registry.refreshInFlight;
}

export function clearLocalAuth() {
  if (!supabase) return;
  for (const key of Object.keys(localStorage)) if (key.startsWith('sb-') && key.endsWith('-auth-token')) localStorage.removeItem(key);
  markSession(null);
  globalThis.dispatchEvent?.(new CustomEvent('auth-local-cleared'));
}

export async function signOut() {
  if (!supabase) {
    clearLocalAuth();
    return { error: null };
  }
  let error = null;
  try {
    ({ error } = await supabase.auth.signOut());
  } finally {
    clearLocalAuth();
  }
  return { error };
}

export function unsubscribeAuth() {
  // The singleton subscription intentionally survives module replacement during Vite HMR.
  // It is registered once per browser context and its callback is replaced on initialization.
}

export function getSupabaseProjectRef() { try { return new URL(url).hostname.split('.')[0]; } catch { return ''; } }
