import { useState } from 'react';
import { useStore } from '../store.jsx';
import { Field, Flower } from '../components/ui.jsx';
import { COUNCILS, UFS } from '../format.js';

export default function Login() {
  const { login, signup, loginDemo, resetPassword } = useStore();
  const [info, setInfo] = useState('');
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
    setError(''); setInfo('');
    if (mode === 'esqueci') {
      if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setError('Informe o e-mail da sua conta.');
      setBusy(true);
      try { await resetPassword(f.email); setInfo('Se houver uma conta com esse e-mail, enviamos um link para criar uma nova senha. Confira também o spam.'); }
      catch (err) { setError(err.message); } finally { setBusy(false); }
      return;
    }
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
      if (isNew) {
        const r = await signup({ name: f.name, email: f.email, password: f.password, role, consent, pro: isPro ? { title: f.title, council: f.council, number: f.number, uf: f.uf, specialty: f.specialty.trim() } : undefined });
        if (r?.confirm) { setMode('entrar'); setInfo('Conta criada. Enviamos um link de confirmação para o seu e-mail; depois é só entrar.'); }
      } else await login({ email: f.email, password: f.password });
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
          {mode !== 'esqueci' && <Field id="f-pass" label="Senha" hint={isNew ? 'Pelo menos 8 caracteres.' : null}><input id="f-pass" className="input" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} value={f.password} onChange={set('password')} /></Field>}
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
              <p className="note">A clínica confere o registro no conselho antes de liberar o acesso aos pacientes.</p>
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
          {info && <p className="note" role="status" style={{ color: 'var(--olive-dk)' }}>{info}</p>}
          <button type="submit" className="btn lg block" disabled={busy}>{busy ? 'Aguarde…' : isNew ? 'Criar conta' : mode === 'esqueci' ? 'Enviar link' : 'Entrar'}</button>
          {mode === 'entrar' && <button type="button" className="linkbtn" onClick={() => { setMode('esqueci'); setError(''); setInfo(''); }}>Esqueci minha senha</button>}
          {mode === 'esqueci' && <button type="button" className="linkbtn" onClick={() => { setMode('entrar'); setError(''); }}>Voltar para entrar</button>}
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="eyebrow" style={{ textAlign: 'center' }}>Explorar com dados de demonstração</span>
          <div className="grid2" style={{ gap: 8 }}>
            <button type="button" className="btn ghost lg" style={{ fontSize: 14 }} onClick={() => loginDemo('patient')}>Como paciente</button>
            <button type="button" className="btn ghost lg" style={{ fontSize: 14 }} onClick={() => loginDemo('pro')}>Como profissional</button>
          </div>
        </div>

        <p className="note" style={{ textAlign: 'center' }}>
          Sua conta e seus registros ficam guardados com segurança no servidor da Realure. As contas de demonstração usam dados ilustrativos e ficam só neste aparelho.
        </p>
      </div>
    </div>
  );
}

/* Chegou pelo link de "esqueci minha senha" */
export function NovaSenha() {
  const { setNewPassword } = useStore();
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (p1.length < 8) return setError('A senha precisa ter pelo menos 8 caracteres.');
    if (p1 !== p2) return setError('As senhas não conferem.');
    setBusy(true);
    try { await setNewPassword(p1); } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <div className="screen">
      <div className="scroll no-nav" style={{ paddingTop: 'calc(44px + var(--safe-top))', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
          <Flower size={48} stroke={0.9} />
          <h1 className="h1">Crie uma nova senha</h1>
        </div>
        <form onSubmit={submit} className="card" style={{ gap: 14 }} noValidate>
          <Field id="n-pass" label="Nova senha" hint="Pelo menos 8 caracteres."><input id="n-pass" className="input" type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} /></Field>
          <Field id="n-pass2" label="Confirme a nova senha"><input id="n-pass2" className="input" type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} /></Field>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn lg block" disabled={busy}>{busy ? 'Aguarde…' : 'Salvar nova senha'}</button>
        </form>
      </div>
    </div>
  );
}
