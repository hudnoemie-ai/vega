// Connexion Google + sauvegarde en ligne (Supabase). Toute la sécurité repose sur les règles RLS de la base :
// chaque personne ne lit que ses lignes ; le partenaire ne lit que la « carte » partagée, jamais le journal.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

let client = null;
export const available = () => typeof window !== 'undefined' && typeof window.supabase?.createClient === 'function';

export function init() {
  if (client || !available()) return client;
  client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'vega.auth' },
  });
  return client;
}

const ok = (v = {}) => ({ ok: true, ...v });
const fail = (e) => ({ ok: false, error: String(e?.message || e || 'erreur') });

export async function getUser() {
  try {
    const c = init(); if (!c) return null;
    const { data } = await c.auth.getSession();
    return data.session?.user || null;
  } catch { return null; }
}

export function onAuth(cb) {
  const c = init(); if (!c) return () => {};
  const { data } = c.auth.onAuthStateChange((_e, session) => cb(session?.user || null));
  return () => data.subscription.unsubscribe();
}

export async function signIn() {
  try {
    const c = init(); if (!c) return fail('hors ligne');
    const { error } = await c.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } },
    });
    return error ? fail(error) : ok();
  } catch (e) { return fail(e); }
}

export async function signOut() { try { await init()?.auth.signOut(); } catch { /* rien */ } }

export async function pullData(uid) {
  try {
    const { data, error } = await init().from('vega_data').select('data, updated_at').eq('user_id', uid).maybeSingle();
    return error ? fail(error) : ok({ row: data });
  } catch (e) { return fail(e); }
}

export async function pushData(uid, data) {
  try {
    const { error } = await init().from('vega_data').upsert({ user_id: uid, data, updated_at: new Date().toISOString() });
    return error ? fail(error) : ok();
  } catch (e) { return fail(e); }
}

export async function pushCard(uid, card) {
  try {
    const { error } = await init().from('vega_card').upsert({ owner_id: uid, card, updated_at: new Date().toISOString() });
    return error ? fail(error) : ok();
  } catch (e) { return fail(e); }
}

export async function pullCards() {
  try {
    const { data, error } = await init().from('vega_card').select('owner_id, card, updated_at');
    return error ? fail(error) : ok({ rows: data || [] });
  } catch (e) { return fail(e); }
}

export async function myLinks() {
  try {
    const { data, error } = await init().from('vega_links').select('owner_id, partner_id, created_at');
    return error ? fail(error) : ok({ rows: data || [] });
  } catch (e) { return fail(e); }
}

export async function createInvite() {
  try {
    const { data, error } = await init().rpc('create_vega_invite');
    return error ? fail(error) : ok({ code: data });
  } catch (e) { return fail(e); }
}

export async function redeem(code) {
  try {
    const { data, error } = await init().rpc('redeem_vega_invite', { p_code: code });
    return error ? fail(error) : ok({ joined: data === true });
  } catch (e) { return fail(e); }
}

export async function unlink(ownerId, partnerId) {
  try {
    const { error } = await init().from('vega_links').delete().eq('owner_id', ownerId).eq('partner_id', partnerId);
    return error ? fail(error) : ok();
  } catch (e) { return fail(e); }
}

// Efface tout ce que ce compte a en ligne (journal, carte, invitations, liens).
export async function wipeRemote(uid) {
  try {
    const c = init();
    const results = await Promise.all([
      c.from('vega_data').delete().eq('user_id', uid),
      c.from('vega_card').delete().eq('owner_id', uid),
      c.from('vega_invites').delete().eq('owner_id', uid),
      c.from('vega_links').delete().eq('owner_id', uid),
      c.from('vega_links').delete().eq('partner_id', uid),
    ]);
    const err = results.find((r) => r.error);
    return err ? fail(err.error) : ok();
  } catch (e) { return fail(e); }
}
