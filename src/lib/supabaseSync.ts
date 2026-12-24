import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { PlannerState } from '../types';
import type { GoogleUserProfile } from './googleAuth';
import { parseImportedState } from './storage';

const ENV_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const ENV_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export function isValidSupabaseConfig(url: string, anonKey: string): boolean {
  return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) && anonKey.length >= 20;
}

export function isCloudSyncConfigured(): boolean {
  return isValidSupabaseConfig(ENV_URL, ENV_ANON_KEY);
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isCloudSyncConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(ENV_URL, ENV_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}

function mapSupabaseUser(user: User): GoogleUserProfile {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const name =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    user.email?.split('@')[0] ||
    'Người dùng Milestone';
  const picture =
    (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
    (typeof meta.picture === 'string' && meta.picture) ||
    undefined;

  return {
    sub: user.id,
    name,
    email: user.email ?? '',
    picture,
    emailVerified: Boolean(user.email_confirmed_at ?? true),
    accessToken: '',
    signedInAt: new Date().toISOString(),
  };
}

export async function startSupabaseGoogleOAuth(): Promise<{ error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { error: 'Chưa cấu hình Supabase Cloud Sync.' };

  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  return error ? { error: error.message } : {};
}

export async function getCloudSessionProfile(): Promise<GoogleUserProfile | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  const user = data.session?.user;
  return user ? mapSupabaseUser(user) : null;
}

export function subscribeCloudAuth(
  onSignedIn: (profile: GoogleUserProfile) => void,
  onSignedOut: () => void,
): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};

  const { data } = client.auth.onAuthStateChange((event, session) => {
    if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
      onSignedIn(mapSupabaseUser(session.user));
    } else if (event === 'SIGNED_OUT') {
      onSignedOut();
    }
  });
  return () => data.subscription.unsubscribe();
}

export async function loadCloudPlannerState(userId: string): Promise<PlannerState | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data, error } = await client
    .from('planner_states')
    .select('state')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data?.state) return null;
  return parseImportedState(JSON.stringify(data.state));
}

export async function saveCloudPlannerState(
  userId: string,
  state: PlannerState,
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  const { error } = await client.from('planner_states').upsert(
    {
      user_id: userId,
      state,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );
  return !error;
}

export async function deleteCloudAccount(userId?: string): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;

  const { error: rpcError } = await client.rpc('delete_my_account');
  if (rpcError && userId) {
    await client.from('planner_states').delete().eq('user_id', userId);
  }
  await client.auth.signOut();
  return !rpcError;
}

export async function signOutCloudSession(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}
