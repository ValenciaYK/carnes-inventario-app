import React, { useEffect, useRef, useState } from 'react';
import { signOut } from '../lib/supabase.js';

export default function LogoutModal({ onClose, onLoggedOut }) {
  const [closing, setClosing] = useState(false);
  const cancelRef = useRef(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !closing) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closing, onClose]);

  async function confirmLogout() {
    if (closing) return;
    setClosing(true);
    try {
      await signOut();
    } finally {
      onLoggedOut();
      setClosing(false);
      onClose();
    }
  }

  return <div className="modal-backdrop"><div className="card modal logout-modal" role="dialog" aria-modal="true" aria-labelledby="logout-title"><div className="panel-head"><div><p className="eyebrow">SESIÓN PROTEGIDA</p><h3 id="logout-title">¿Cerrar sesión?</h3></div></div><p className="page-description">¿Estás seguro de que deseas salir? Tendrás que iniciar sesión nuevamente para continuar.</p><div className="modal-actions"><button type="button" className="select" onClick={onClose} disabled={closing} ref={cancelRef}>Cancelar</button><button type="button" className="primary danger-button" onClick={confirmLogout} disabled={closing}>{closing ? 'Cerrando sesión…' : 'Cerrar sesión'}</button></div></div></div>;
}
