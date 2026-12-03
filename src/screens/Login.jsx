import { useState } from 'react';
import { useStore } from '../store.jsx';
import { Field, Flower } from '../components/ui.jsx';
import { COUNCILS, UFS } from '../format.js';

export default function Login() {
  const { login, signup, loginDemo } = useStore();
  const [mode, setMode] = useState('entrar');
  const [role, setRole] = useState('paciente');
  const [f, setF] = useState({ name: '', email: '', password: '', password2: '', title: '', council: 'CRM', number: '', uf: 'SP', specialty: '' });
  const [terms, setTerms] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isNew = mode === 'cadastro';
  const isPro = role === 'profissional';
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (isNew) {
      if (f.name.trim().length < 3) return setError('Informe seu nome completo.');
      if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setError('Informe um e-mail válido.');
      if (f.password.length < 8) return setError('A senha precisa ter pelo menos 8 caracteres.');
      if (f.password !== f.password2) return setError('As senhas não conferem.');
      if (isPro && !/^\d{3,8}$/.test(f.number)) return setError('Informe o número do registro no conselho (só números).');
      if (!terms) return setError('Para continuar, aceite os Termos de Uso e a Política de Privacidade.');
      if (!isPro && !consent) return setError('Para usar o acompanhamento, autorize o tratamento dos seus dados de saúde.');
    }
    setBusy(true);
    try {
      if (isNew) await signup({ name: f.name, email: f.email, password: f.password, role, consent, pro: isPro ? { title: f.title, council: f.council, number: f.number, uf: f.uf, specialty: f.specialty.trim() } : undefined });
      else await login({ email: f.email, password: f.password });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen">
      <div className="scroll no-nav" style={{ paddingTop: 'calc(44px + var(--safe-top))', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
          <div style={{ width: 84, height: 84, borderRadius: 26, background: 'var(--butter)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Flower size={56} stroke={0.9} />
          </div>
          <span style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.01em' }}>realure</span>
          <p className="serif" style={{ margin: 0, fontSize: 26, fontStyle: 'italic', color: 'var(--olive-dk)' }}>to live a light Life.</p>
        </div>

        <div className="seg" role="tablist" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <button type="button" role="tab" aria-selected={!isNew} className={!isNew ? 'on' : ''} onClick={() => { setMode('entrar'); setError(''); }}>Entrar</button>
          <button type="button" role="tab" aria-selected={isNew} className={isNew ? 'on' : ''} onClick={() => { setMode('cadastro'); setError(''); }}>Criar conta</button>
        </div>

        <form onSubmit={submit} className="card" style={{ gap: 14 }} noValidate>
          {isNew && (
            <div role="radiogroup" aria-label="Tipo de acesso" className="grid2" style={{ gap: 8 }}>
              {[['paciente', 'Sou paciente'], ['profissional', 'Sou profissional de saúde']].map(([k, l]) => (
                <button key={k} type="button" role="radio" aria-checked={role === k} className={'chip' + (role === k ? ' on' : '')} style={{ minHeight: 52, fontSize: 13, lineHeight: 1.2 }} onClick={() => setRole(k)}>{l}</button>
              ))}
            </div>
          )}
          {isNew && <Field id="f-name" label="Nome completo"><input id="f-name" className="input" autoComplete="name" value={f.name} onChange={set('name')} /></Field>}
          <Field id="f-email" label="E-mail"><input id="f-email" className="input" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={f.email} onChange={set('email')} /></Field>
          <Field id="f-pass" label="Senha" hint={isNew ? 'Pelo menos 8 caracteres.' : null}><input id="f-pass" className="input" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} value={f.password} onChange={set('password')} /></Field>
          {isNew && <Field id="f-pass2" label="Confirme a senha"><input id="f-pass2" className="input" type="password" autoComplete="new-password" value={f.password2} onChange={set('password2')} /></Field>}

          {isNew && isPro && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr 0.9fr', gap: 8 }}>
                <Field id="f-council" label="Conselho">
                  <select id="f-council" className="input" value={f.council} onChange={set('council')}>{COUNCILS.map((c) => <option key={c}>{c}</option>)}</select>
                </Field>
                <Field id="f-number" label="Nº registro"><input id="f-number" className="input" inputMode="numeric" value={f.number} onChange={(e) => setF({ ...f, number: e.target.value.replace(/\D/g, '').slice(0, 8) })} /></Field>
                <Field id="f-uf" label="UF">
                  <select id="f-uf" className="input" value={f.uf} onChange={set('uf')}>{UFS.map((u) => <option key={u}>{u}</option>)}</select>
                </Field>
              </div>
              <Field id="f-title" label="Como prefere ser chamado(a)">
                <select id="f-title" className="input" value={f.title} onChange={set('title')}>{[['', 'Só pelo nome'], ['Dr.', 'Dr.'], ['Dra.', 'Dra.'], ['Nutri.', 'Nutri.'], ['Psic.', 'Psic.'], ['Enf.', 'Enf.']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              </Field>
              <Field id="f-spec" label="Especialidade"><input id="f-spec" className="input" placeholder="Ex.: Nutrição clínica" value={f.specialty} onChange={set('specialty')} /></Field>
              <p className="note">Na versão com servidor, o registro é conferido pela clínica antes de liberar o acesso a pacientes.</p>
            </>
          )}

          {isNew && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label className="check"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
                <span>Li e aceito os <a href="#/termos">Termos de Uso</a> e a <a href="#/termos">Política de Privacidade</a>.</span></label>
              {!isPro && (
                <label className="check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  <span>Autorizo a Realure a tratar meus dados de saúde (medições, exames, fotos, humor e rotina) para o meu acompanhamento e a compartilhá-los com a minha equipe de cuidado. Posso revogar quando quiser.</span></label>
              )}
            </div>
          )}

          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn lg block" disabled={busy}>{busy ? 'Aguarde…' : isNew ? 'Criar conta' : 'Entrar'}</button>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="eyebrow" style={{ textAlign: 'center' }}>Explorar com dados de demonstração</span>
          <div className="grid2" style={{ gap: 8 }}>
            <button type="button" className="btn ghost lg" style={{ fontSize: 14 }} onClick={() => loginDemo('patient')}>Como paciente</button>
            <button type="button" className="btn ghost lg" style={{ fontSize: 14 }} onClick={() => loginDemo('pro')}>Como profissional</button>
          </div>
        </div>

        <p className="note" style={{ textAlign: 'center' }}>
          Versão de teste: contas e registros ficam salvos só neste aparelho. Os dados clínicos exibidos são ilustrativos.
        </p>
      </div>
    </div>
  );
}
