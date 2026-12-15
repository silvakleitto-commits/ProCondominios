/**
 * ProCondominios - Cliente Supabase único (fonte da verdade da conexão).
 * Credenciais vêm de window.CONDOGEST_CONFIG (config.js, carregado como script clássico
 * e também usado por gerenciamentoclientes/) com override opcional via localStorage.
 * O SDK @supabase/supabase-js continua carregado por CDN (window.supabase).
 */

const CLOUD_CONFIG_KEY = 'condogest_supabase_override';

let _supabaseClient = null;
let _supabaseSignature = '';

export function getCloudConfig() {
  const fileCfg = window.CONDOGEST_CONFIG || {};
  let override = {};
  try {
    const raw = localStorage.getItem(CLOUD_CONFIG_KEY);
    if (raw) override = JSON.parse(raw);
  } catch (e) {
    override = {};
  }
  return {
    url: (override.SUPABASE_URL || fileCfg.SUPABASE_URL || '').trim(),
    anonKey: (override.SUPABASE_ANON_KEY || fileCfg.SUPABASE_ANON_KEY || '').trim()
  };
}

export function saveCloudConfig(url, anonKey) {
  localStorage.setItem(CLOUD_CONFIG_KEY, JSON.stringify({
    SUPABASE_URL: (url || '').trim(),
    SUPABASE_ANON_KEY: (anonKey || '').trim()
  }));
  _supabaseClient = null;
  _supabaseSignature = '';
}

export function getSupabaseClient() {
  const cfg = getCloudConfig();
  if (!cfg.url || !cfg.anonKey || !window.supabase || !window.supabase.createClient) {
    return null;
  }
  const sig = `${cfg.url}|${cfg.anonKey}`;
  if (_supabaseClient && _supabaseSignature === sig) {
    return _supabaseClient;
  }
  _supabaseClient = window.supabase.createClient(cfg.url, cfg.anonKey);
  _supabaseSignature = sig;
  return _supabaseClient;
}

export function isCloudEnabled() {
  return Boolean(getSupabaseClient());
}
