import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { requestContext } from './requestContext.js';

const required = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'];
const missing = required.filter((name) => !process.env[name]);
export const supabaseConfigured = missing.length === 0;
export const missingSupabaseVariables = missing;

function decodeClaims(value) {
  try {
    const part = String(value || '').split('.')[1];
    return part ? JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) : null;
  } catch { return null; }
}

export function credentialDiagnostics(value) {
  const claims = decodeClaims(value);
  return {
    fingerprint: value ? `${createHash('sha256').update(String(value)).digest('hex').slice(0, 12)}…` : null,
    iat: claims?.iat ?? null,
    exp: claims?.exp ?? null,
    issuer: claims?.iss ?? null,
    audience: claims?.aud ?? null,
    now: Math.floor(Date.now() / 1000),
  };
}

export const backendCredentialDiagnostics = credentialDiagnostics(process.env.SUPABASE_SERVICE_ROLE_KEY);

async function instrumentedFetch(input, init = {}) {
  const started = performance.now();
  const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined));
  const auth = headers.get('authorization');
  const requestInfo = { fingerprint: auth ? `${createHash('sha256').update(auth.replace(/^Bearer\s+/i, '')).digest('hex').slice(0, 12)}…` : null, endpoint: String(input).replace(/([?&])apikey=[^&]+/i, '$1apikey=<redacted>') };
  const context = requestContext.getStore();
  const response = await globalThis.fetch(input, init);
  if (process.env.NODE_ENV !== 'production') {
    const body = response.clone();
    let code = null; let message = null;
    try { const json = await body.json(); code = json.code || json.error?.code || null; message = json.message || json.error_description || null; } catch { /* non-JSON response */ }
    console.debug(JSON.stringify({ event: 'postgrest', requestId: context?.requestId || null, refreshRunId: context?.refreshRunId || null, apiEndpoint: context?.endpoint || null, ...requestInfo, status: response.status, code, message, durationMs: Math.round(performance.now() - started) }));
  }
  return response;
}

export const supabase = supabaseConfigured ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  global: { fetch: instrumentedFetch },
}) : null;
