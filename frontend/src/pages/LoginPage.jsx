import React, { useState } from 'react';
import { setAuthSession, supabase, supabaseConfigured } from '../lib/supabase.js';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) return;
    setLoading(true);
    try {
      if (!supabaseConfigured || !supabase) {
        setError('La autenticación no está configurada. Revisa las variables del frontend.');
        return;
      }
      const result = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error || !result.data?.session) setError('Correo o contraseña incorrectos.');
      else setAuthSession(result.data.session, 'SIGNED_IN');
    } catch (_error) {
      setError('No se pudo iniciar sesión. Inténtalo nuevamente.');
    } finally {
      setLoading(false);
    }
  }

  return <main className="login-page"><section className="card login-card"><div className="brand login-brand"><span className="brand-mark">CP</span><span><strong>Carnes</strong><small>El Porvenir</small></span></div><h1>Iniciar sesión</h1><p className="page-description">Accede al control administrativo del negocio.</p><form className="login-form" onSubmit={submit}><div className="field"><label htmlFor="login-email">Correo electrónico</label><input className="input" id="login-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} onInput={(event) => setEmail(event.currentTarget.value)} required /></div><div className="field"><label htmlFor="login-password">Contraseña</label><input className="input" id="login-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} onInput={(event) => setPassword(event.currentTarget.value)} required /></div>{error && <div className="form-error" role="alert">{error}</div>}<button className="primary" type="submit" disabled={loading || !email.trim() || !password}>{loading ? 'Validando...' : 'Ingresar'}</button></form></section></main>;
}
