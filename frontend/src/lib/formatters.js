export const currency = (value) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Number(value) || 0);
export const parseLocalDate = (value) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null; const [year, month, day] = value.split('-').map(Number); return new Date(year, month - 1, day, 12); };
export const date = (value) => { const parsed = parseLocalDate(value); return parsed ? parsed.toLocaleDateString('es-CO') : '—'; };
export const month = (value) => { if (!/^\d{4}-\d{2}$/.test(value || '')) return '—'; const parsed = new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, 1, 12); return parsed.toLocaleDateString('es-CO', { month: 'short', year: 'numeric' }); };
export const formatPercentage = (value) => value == null ? 'Pendiente' : `${(Number(value) * 100).toFixed(2)}%`;
export const safeDivide = (numerator, denominator) => Number(denominator) === 0 ? null : Number(numerator) / Number(denominator);
export const today = () => new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
