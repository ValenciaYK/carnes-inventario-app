import { clearLocalAuth, getAuthSession, recoverAuthSession } from './lib/supabase.js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
let requestContext = null;
export function setApiRequestContext(context) { requestContext = context; }

function isExpired(session) { return Boolean(session?.expires_at && session.expires_at <= Math.floor(Date.now() / 1000)); }

async function request(path, options = {}, retried = false) {
  const started = performance.now();
  const method = String(options.method || 'GET').toUpperCase();
  const url = `${API_URL}${path}`;
  const session = await getAuthSession();
  const token = session?.access_token;
  if (import.meta.env.DEV) console.debug(`[api] auth ${method} ${path}`, { authHeader: Boolean(token), session: Boolean(session), tokenExpired: isExpired(session) });
  if (!token) {
    const requestError = new Error('La sesión no es válida o ha expirado.');
    requestError.status = 401; requestError.code = 'UNAUTHENTICATED'; requestError.path = path; requestError.method = method;
    throw requestError;
  }
  const headers = { 'Content-Type': 'application/json', ...options.headers, Authorization: `Bearer ${token}` };
  if (requestContext?.refreshRunId) headers['X-Refresh-Run-Id'] = requestContext.refreshRunId;
  if (requestContext?.reason) headers['X-Refresh-Reason'] = requestContext.reason;
  let response;
  try { response = await fetch(url, { ...options, method, headers }); } catch (cause) {
    const requestError = new Error('No se pudo conectar con el servidor local. Verifica que el backend esté ejecutándose.');
    requestError.code = 'NETWORK_ERROR'; requestError.status = 0; requestError.path = path; requestError.method = method; requestError.cause = cause;
    throw requestError;
  }
  const requestId = response.headers.get('X-Request-Id');
  if (import.meta.env.DEV) console.debug('[api]', { refreshRunId: requestContext?.refreshRunId || null, requestId, method, endpoint: path, HTTP: response.status, durationMs: Math.round(performance.now() - started) });
  if (response.status === 204) return null;
  let body;
  try { body = await response.json(); } catch (cause) {
    const requestError = new Error(`El servidor respondió con HTTP ${response.status}, pero no entregó una respuesta válida.`);
    requestError.status = response.status; requestError.code = 'INVALID_RESPONSE'; requestError.path = path; requestError.method = method; requestError.cause = cause;
    throw requestError;
  }
  if (!response.ok) {
    const requestError = new Error(body.error?.message || body.error || `El servidor respondió con HTTP ${response.status}.`);
    requestError.status = response.status; requestError.code = body.error?.code || 'HTTP_ERROR'; requestError.path = path; requestError.method = method;
    requestError.requestId = body.meta?.requestId || requestId; requestError.details = body.error?.details || [];
    if (response.status === 401 && !retried) {
      let recovered = null;
      try { recovered = await recoverAuthSession(); } catch { recovered = null; }
      if (recovered) return request(path, options, true);
      clearLocalAuth();
    }
    throw requestError;
  }
  return body.data !== undefined ? body.data : body;
}

export function describeApiError(error, context = 'La operación') {
  if (error?.code === 'NETWORK_ERROR' || error?.status === 0) return 'No se pudo conectar con el servidor local. Verifica que el backend esté ejecutándose.';
  const endpoint = error?.path ? `${error.method || 'GET'} ${error.path}` : '';
  const diagnostic = import.meta.env.DEV && endpoint ? ` [${endpoint}${error.status ? ` · HTTP ${error.status}` : ''}${error.code ? ` · ${error.code}` : ''}]` : '';
  if (error?.status === 401 || error?.status === 403) return `La sesión no es válida o ha expirado.${diagnostic}`;
  return error?.path ? `${context} (${endpoint}): ${error.message}` : `${context}: ${error?.message || 'Error desconocido.'}`;
}

export const api = {
  list: (resource, params = {}) => request(`/v1/${resource}?${new URLSearchParams(params)}`),
  listAll: async (resource, params = {}) => { const rows = []; let page = 1; while (true) { const batch = await request(`/v1/${resource}?${new URLSearchParams({ ...params, page, pageSize: 100 })}`); rows.push(...batch); if (batch.length < 100) break; page += 1; } return rows; },
  create: (resource, payload) => request(`/${resource}`, { method: 'POST', body: JSON.stringify(payload) }),
  update: (resource, id, payload) => request(`/${resource}/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  remove: (resource, id) => request(`/${resource}/${id}`, { method: 'DELETE' }),
  bulkRemove: (resource, ids) => request(`/v1/${resource}/bulk`, { method: 'DELETE', body: JSON.stringify({ ids }) }),
  backup: () => request('/backup'), importBackup: (payload) => request('/backup/import', { method: 'POST', body: JSON.stringify(payload) }),
  cuadreSiguiente: () => request('/cuadres-caja/siguiente'), cuadrePreview: (payload) => request('/cuadres-caja/preview', { method: 'POST', body: JSON.stringify(payload) }), cuadreCreate: (payload) => request('/cuadres-caja', { method: 'POST', body: JSON.stringify(payload) }),
  cuadreContinuityPending: () => request('/cuadres-caja/continuidad-pendiente'), cuadreRecoverContinuity: () => request('/cuadres-caja/recuperar-continuidad', { method: 'POST' }), cuadreReconcileInventory: (inventoryId, observacion) => request('/cuadres-caja/reconciliar-inventario', { method: 'POST', body: JSON.stringify({ inventoryId, observacion }) }),
  cuadreList: () => request('/cuadres-caja'), cuadreListAll: async () => { const rows = []; let page = 1; while (true) { const batch = await request(`/cuadres-caja?page=${page}&pageSize=100`); rows.push(...batch); if (batch.length < 100) break; page += 1; } return rows; }, cuadreGet: (id) => request(`/cuadres-caja/${id}`), cuadreAnular: (id, motivo) => request(`/cuadres-caja/${id}/anular`, { method: 'PATCH', body: JSON.stringify({ motivo }) }), cuadreUpdate: (id, payload) => request(`/cuadres-caja/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }), cuadreDelete: (id) => request(`/cuadres-caja/${id}`, { method: 'DELETE' }),
  correctionStart: (motivo) => request('/cuadres-caja/correccion', { method: 'POST', body: JSON.stringify({ motivo }) }), correctionStage: (sessionId, payload) => request(`/cuadres-caja/correccion/${sessionId}/operaciones`, { method: 'POST', body: JSON.stringify(payload) }), correctionFinalize: (sessionId) => request(`/cuadres-caja/correccion/${sessionId}/finalizar`, { method: 'POST' }), correctionCancel: (sessionId) => request(`/cuadres-caja/correccion/${sessionId}/cancelar`, { method: 'POST' }),
  inventoryList: () => request('/v1/inventarios'), inventoryListAll: () => api.listAll('inventarios'),
};
