const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, { headers: { 'Content-Type': 'application/json', ...options.headers }, ...options });
  if (response.status === 204) return null;
  const body = await response.json();
  if (!response.ok) throw new Error(body.error?.message || body.error || 'No se pudo completar la operación');
  return body.data !== undefined ? body.data : body;
}
export const api = {
  list: (resource, params = {}) => request(`/v1/${resource}?${new URLSearchParams(params)}`),
  create: (resource, payload) => request(`/${resource}`, { method: 'POST', body: JSON.stringify(payload) }),
  update: (resource, id, payload) => request(`/${resource}/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  remove: (resource, id) => request(`/${resource}/${id}`, { method: 'DELETE' }),
  bulkRemove: (resource, ids) => request(`/v1/${resource}/bulk`, { method: 'DELETE', body: JSON.stringify({ ids }) }),
  backup: () => request('/backup'),
  importBackup: (payload) => request('/backup/import', { method: 'POST', body: JSON.stringify(payload) }),
  cuadreSiguiente: () => request('/cuadres-caja/siguiente'),
  cuadrePreview: (payload) => request('/cuadres-caja/preview', { method: 'POST', body: JSON.stringify(payload) }),
  cuadreCreate: (payload) => request('/cuadres-caja', { method: 'POST', body: JSON.stringify(payload) }),
  cuadreList: () => request('/cuadres-caja'),
  cuadreGet: (id) => request(`/cuadres-caja/${id}`),
  cuadreAnular: (id, motivo) => request(`/cuadres-caja/${id}/anular`, { method: 'PATCH', body: JSON.stringify({ motivo }) }),
  cuadreUpdate: (id, payload) => request(`/cuadres-caja/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  cuadreDelete: (id) => request(`/cuadres-caja/${id}`, { method: 'DELETE' }),
  inventoryList: () => request('/v1/inventarios'),
};
