import { useState } from 'react';
import { useStore } from '../store.jsx';
import { Flower } from '../components/ui.jsx';

export default function Login() {
  const { login, signup, loginDemo } = useStore();
  const [mode, setMode] = useState('entrar');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isNew = mode === 'cadastro';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (isNew) {
      if (name.trim().length < 2) return setError('Informe seu nome.');
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Informe um e-mail válido.');
      if (password.length < 6) return setError('A senha precisa ter pelo menos 6 caracteres.');
      if (password !== password2) return setError('As senhas não conferem.');
    }
    setBusy(true);
    try {
      if (isNew) await signup({ name, email, password });
      else await login({ email, password });
      location.hash = '#/';
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (m) => { setMode(m); setError(''); };

  return (
    <div className="screen">
      <div className="scroll no-nav" style={{ paddingTop: 'calc(48px + var(--safe-top))', gap: 22 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
          <div style={{ width: 84, height: 84, borderRadius: 26, background: 'var(--butter)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Flower size={52} stroke={1.1} />
          </div>
          <span style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.01em' }}>realure</span>
          <p className="serif" style={{ margin: 0, fontSize: 26, fontStyle: 'italic', color: 'var(--olive-dk)' }}>to live a light Life.</p>
        </div>

        <div className="seg" role="tablist" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <button type="button" role="tab" aria-selected={!isNew} className={!isNew ? 'on' : ''} onClick={() => switchMode('entrar')}>Entrar</button>
          <button type="button" role="tab" aria-selected={isNew} className={isNew ? 'on' : ''} onClick={() => switchMode('cadastro')}>Criar conta</button>
        </div>

        <form onSubmit={submit} className="card" style={{ gap: 14 }} noValidate>
          {isNew && (
            <div className="field">
              <label htmlFor="f-name">Nome completo</label>
              <input id="f-name" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          )}
          <div className="field">
            <label htmlFor="f-email">E-mail</label>
            <input id="f-email" className="input" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="f-pass">Senha</label>
            <input id="f-pass" className="input" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {isNew && (
            <div className="field">
              <label htmlFor="f-pass2">Confirme a senha</label>
              <input id="f-pass2" className="input" type="password" autoComplete="new-password" value={password2} onChange={(e) => setPassword2(e.target.value)} />
            </div>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn lg block" disabled={busy}>{busy ? 'Aguarde…' : isNew ? 'Criar conta' : 'Entrar'}</button>
        </form>

        <button type="button" className="btn ghost lg block" onClick={async () => { await loginDemo(); location.hash = '#/'; }}>
          Explorar com a conta de demonstração
        </button>

        <p className="note" style={{ textAlign: 'center' }}>
          Versão de teste: sua conta e seus registros ficam salvos só neste aparelho.
          Os dados de saúde exibidos são ilustrativos.
        </p>
      </div>
    </div>
  );
}
