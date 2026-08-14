import { credentialDiagnostics, supabase } from './supabase.js';

const development = process.env.NODE_ENV !== 'production';
function authError(message, status = 401, code = 'UNAUTHENTICATED', details = []) { const error = new Error(message); error.status = status; error.code = code; error.details = details; return error; }
export function extractBearerToken(header = '') { const match = String(header).match(/^Bearer\s+([^\s]+)$/i); return match?.[1] || null; }
function tokenPayload(token) { try { const part = String(token).split('.')[1]; return part ? JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) : null; } catch { return null; } }
function authDetails(request, reason, header, token) { const payload = tokenPayload(token); return { reason, authHeader: Boolean(header), tokenExpired: Boolean(payload?.exp && payload.exp <= Math.floor(Date.now() / 1000)), requestId: request.id }; }

export function createAuthMiddleware(authClient = supabase) { return async function authenticate(request, _response, next) {
  const started = performance.now();
  const header = request.get('authorization') || '';
  const token = extractBearerToken(header);
  const base = { requestId: request.id, refreshRunId: request.refreshRunId || null, authorizationPresent: Boolean(header), bearerWellFormed: Boolean(token) };
  if (development) console.debug(JSON.stringify({ ...base, event: 'start', userToken: credentialDiagnostics(token) }));
  try {
    if (!header) throw authError('Se requiere una sesión autenticada.', 401, 'AUTH_HEADER_MISSING', [authDetails(request, 'header ausente', header, token)]);
    if (!token) throw authError('El encabezado Authorization no tiene formato Bearer válido.', 401, 'AUTH_HEADER_MALFORMED', [authDetails(request, 'token mal formado', header, token)]);
    const payload = tokenPayload(token);
    if (payload?.exp && payload.exp <= Math.floor(Date.now() / 1000)) throw authError('El token de sesión está vencido.', 401, 'AUTH_TOKEN_EXPIRED', [authDetails(request, 'token expirado', header, token)]);
    const result = authClient.auth.getClaims
      ? await authClient.auth.getClaims(token)
      : await authClient.auth.getUser(token);
    if (!authClient.auth.getClaims) {
      if (result.error || !result.data?.user) throw authError('La sesión fue rechazada por Supabase.', 401, 'AUTH_TOKEN_REJECTED', [authDetails(request, 'token rechazado por Supabase', header, token)]);
      const user = result.data.user;
      request.user = user; request.accessToken = token;
      if (development) console.debug(JSON.stringify({ ...base, event: 'end', result: 'accepted', validation: 'getUser', durationMs: Math.round(performance.now() - started) }));
      return next();
    }
    if (result.error || !result.data?.claims?.sub) throw authError('La sesión fue rechazada por Supabase.', 401, 'AUTH_TOKEN_REJECTED', [authDetails(request, 'token rechazado por Supabase', header, token)]);
    const claims = result.data.claims;
    const expectedIssuer = `${process.env.SUPABASE_URL}/auth/v1`;
    if (claims.iss !== expectedIssuer || claims.aud !== 'authenticated') throw authError('El token no corresponde al proyecto o audiencia esperada.', 401, 'AUTH_TOKEN_REJECTED', [authDetails(request, 'issuer o audience inválidos', header, token)]);
    request.user = { id: claims.sub, aud: claims.aud, role: claims.role, email: claims.email }; request.accessToken = token;
    request.userTokenDiagnostics = credentialDiagnostics(token);
    if (development) console.debug(JSON.stringify({ ...base, event: 'end', result: 'accepted', durationMs: Math.round(performance.now() - started), userToken: request.userTokenDiagnostics }));
    next();
  } catch (error) {
    if (development) console.warn(JSON.stringify({ ...base, event: 'end', result: 'rejected', reason: error.details?.[0]?.reason || error.code, code: error.code, durationMs: Math.round(performance.now() - started) }));
    next(error);
  }
}; }
export const authenticate = createAuthMiddleware();

export function createBusinessResolver(dbClient = supabase, preferredBusinessId = process.env.BUSINESS_ID) { return async function resolveBusiness(request, _response, next) {
  try {
    let query = dbClient.from('business_members').select('business_id, role').eq('user_id', request.user.id).eq('is_active', true);
    if (preferredBusinessId) query = query.eq('business_id', preferredBusinessId);
    const result = await query.order('business_id').limit(1).maybeSingle();
    if (result.error) throw result.error;
    if (!result.data) throw authError('El usuario no tiene un negocio asignado.', 403, 'BUSINESS_ACCESS_DENIED', [{ reason: 'usuario válido sin business/member activo', authHeader: true, tokenExpired: false, requestId: request.id }]);
    request.businessId = result.data.business_id; request.businessRole = result.data.role; next();
  } catch (error) { next(error); }
}; }
export const resolveBusiness = createBusinessResolver();
