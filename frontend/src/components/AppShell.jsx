import React from 'react';
import { navigation } from '../lib/constants.js';
import { today } from '../lib/formatters.js';

export default function AppShell({ view, onViewChange, children, loading, error }) {
  const title = navigation.find((item) => item.key === view)?.label || 'Dashboard';
  return <div className="app-shell"><aside className="sidebar"><div className="brand"><span className="brand-mark">CP</span><span><strong>Carnes</strong><small>El Porvenir</small></span></div><nav aria-label="Navegación principal">{navigation.map((item) => <button className={`nav-item ${view === item.key ? 'active' : ''}`} key={item.key} onClick={() => onViewChange(item.key)}><span>{item.icon}</span>{item.label}</button>)}</nav><div className="sidebar-footer"><span className="status-dot" />Supabase conectado</div></aside><main className="main-content"><header className="topbar"><div><p className="eyebrow">CONTROL ADMINISTRATIVO</p><h1>{title}</h1></div><div className="topbar-meta"><span>{today()}</span><span className="avatar">EP</span></div></header><section className="content">{error && <div className="alert danger">{error}</div>}{loading ? <div className="loading"><span className="spinner" />Cargando información...</div> : children}</section></main></div>;
}
