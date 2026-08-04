import React from 'react';

export default function MetricCard({ label, value, note, tone = '' }) { return <article className={`card metric-card ${tone}`}><span className="metric-label">{label}</span><strong className="metric-value">{value}</strong>{note && <span className="metric-note">{note}</span>}</article>; }
