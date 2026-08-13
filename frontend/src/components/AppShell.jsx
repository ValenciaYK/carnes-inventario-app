import React from 'react';
import { navigation } from '../lib/constants.js';
import { today } from '../lib/formatters.js';
import LogoutModal from './LogoutModal.jsx';

export default function AppShell({ view, onViewChange, children, loading, error, user, onLoggedOut }) {
  const [logoutOpen, setLogoutOpen] = React.useState(false);
  const title = navigation.find((item) => item.key === view)?.label || 'Dashboard';
  return <><div className="app-shell"><aside className="sidebar"><div className="brand"><span className="brand-mark">CP</span><span><strong>Carnes</strong><small>El Porvenir</small></span></div><nav aria-label="Navegación principal">{navigation.map((item) => <button className={`nav-item ${view === item.key ? 'active' : ''}`} key={item.key} onClick={() => onViewChange(item.key)}><span>{item.icon}</span>{item.label}</button>)}</nav><div className="sidebar-footer"><span className="status-dot" />Sesión protegida</div></aside><main className="main-content"><header className="topbar"><div><p className="eyebrow">CONTROL ADMINISTRATIVO</p><h1>{title}</h1></div><div className="topbar-meta"><span>{today()}</span><span title={user?.email} className="avatar">{(user?.email?.[0] || 'E').toUpperCase()}</span><button className="icon-button danger-text" onClick={() => setLogoutOpen(true)}>Cerrar sesión</button></div></header><section className="content">{error && <div className="alert danger">{error}</div>}{loading ? <div className="loading"><span className="spinner" />Cargando información...</div> : children}</section></main></div>{logoutOpen && <LogoutModal onClose={() => setLogoutOpen(false)} onLoggedOut={onLoggedOut} />}</>;
}
