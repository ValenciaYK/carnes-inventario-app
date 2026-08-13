import React, { useState } from 'react';
import { api } from '../api.js';

export default function ListsPage({ lists, onRefresh }) {
  const [message, setMessage] = useState('');
  async function add(type) { const value = window.prompt('Nuevo valor:')?.trim(); if (!value) return; try { await api.create('listas', { tipo: type, valor: value }); setMessage('Lista actualizada'); onRefresh(); } catch (error) { setMessage(error.message); } }
  async function remove(item) { if (!window.confirm(`¿Eliminar ${item.valor}?`)) return; try { await api.remove('listas', item.id); onRefresh(); } catch (error) { setMessage(error.message); } }
  return <><div className="page-heading"><div><p className="eyebrow">CONFIGURACIÓN</p><h2>Listas maestras</h2><p className="page-description">Administra los valores disponibles en los formularios.</p></div></div>{message && <div className="alert">{message}</div>}<div className="list-grid">{Object.entries(lists).filter(([type]) => type !== 'formasPago').map(([type, values]) => <section className="card list-card" key={type}><div className="panel-head"><h3>{type}</h3><button className="small-action" onClick={() => add(type)}>＋ Agregar</button></div><div className="chips">{values.map((item) => <span className="chip" key={item.id}>{item.valor}<button onClick={() => remove(item)} aria-label={`Eliminar ${item.valor}`}>×</button></span>)}</div></section>)}</div></>;
}
