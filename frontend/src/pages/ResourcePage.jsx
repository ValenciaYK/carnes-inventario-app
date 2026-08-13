import React, { useMemo, useState } from 'react';
import DataTable from '../components/DataTable.jsx';
import { resourceConfig } from '../lib/constants.js';

export default function ResourcePage({ resource, rows, onCreate, onEdit, onDelete, onBulkDelete, isProtected }) {
  const config = resourceConfig[resource];
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => rows.filter((row) => JSON.stringify(row).toLowerCase().includes(query.toLowerCase())), [rows, query]);
  return <><div className="page-heading"><div><p className="eyebrow">GESTI&Oacute;N OPERATIVA</p><h2>{config.title}</h2><p className="page-description">{config.description}</p></div><button className="primary" onClick={onCreate}>&#xFF0B; {config.action}</button></div><div className="toolbar card"><div className="search-wrap"><span>&#x2315;</span><input className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar registros..." /></div><span className="record-count">{filtered.length} registros</span></div><section className="card table-card"><DataTable resource={resource} rows={filtered} onEdit={onEdit} onDelete={onDelete} onBulkDelete={onBulkDelete} isProtected={isProtected} /></section></>;
}
