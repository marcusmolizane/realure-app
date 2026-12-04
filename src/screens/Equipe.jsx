import { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { Field, Icon, TopBack } from '../components/ui.jsx';
import { COUNCILS, UFS } from '../format.js';

const DEMO_TEAM = [
  { professional_id: 'd1', name: 'Frederico Chaves', title: 'Dr.', specialty: 'Medicina do estilo de vida', council: 'CRM 123456/SP', verified: true },
  { professional_id: 'd2', name: 'Helena Prado', title: 'Nutri.', specialty: 'Nutrição clínica', council: 'CRN 45678/SP', verified: true },
];

/* Minha equipe: o paciente escolhe quem pode acompanhar seus dados */
export default function Equipe() {
  const { user, showToast } = useStore();
  const [team, setTeam] = useState(user.cloud ? null : DEMO_TEAM);
  const [q, setQ] = useState({ council: 'CRM', number: '', uf: 'SP' });
  const [found, setFound] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const share = [...(user.consents || [])].reverse().find((c) => c.type === 'dados_saude');

  const reload = async () => {
    const { myTeam, friendly } = await import('../cloud.js');
    try { setTeam(await myTeam()); } catch (err) { setError(friendly(err)); setTeam([]); }
  };
  useEffect(() => { if (user.cloud) reload(); }, []); // eslint-disable-line

  const search = async (e) => {
    e.preventDefault();
    setError(''); setFound(null);
    if (!/^\d{3,8}$/.test(q.number)) return setError('Informe o número do registro (só números).');
    if (!user.cloud) return setError('Na conta de demonstração a equipe é fixa.');
    setBusy(true);
    const { findProfessional, friendly } = await import('../cloud.js');
    try {
      const r = await findProfessional(q.council, q.number, q.uf);
      if (!r.length) setError('Nenhum profissional com esse registro tem conta na Realure. Peça para ele criar a conta como profissional.');
      setFound(r[0] || null);
    } catch (err) { setError(friendly(err)); } finally { setBusy(false); }
  };

  const add = async () => {
    const { addToTeam, friendly } = await import('../cloud.js');
    try {
      await addToTeam(user.id, found.id);
      showToast(`${[found.title, found.name].filter(Boolean).join(' ')} agora faz parte da sua equipe.`);
      setFound(null); setQ({ ...q, number: '' });
      reload();
    } catch (err) { setError(String(err.message).includes('duplicate') ? 'Esse profissional já está na sua equipe.' : friendly(err)); }
  };

  const remove = async (t) => {
    if (!user.cloud) return showToast('Na conta de demonstração a equipe é fixa.');
    if (!confirm(`Remover ${t.name} da sua equipe? Ele deixa de ver seus dados na hora.`)) return;
    const { removeFromTeam, friendly } = await import('../cloud.js');
    try { await removeFromTeam(user.id, t.professional_id); showToast('Profissional removido da equipe.'); reload(); } catch (err) { showToast(friendly(err)); }
  };

  return (
    <div className="screen">
      <TopBack eyebrow="Seu cuidado" title="Minha equipe" back="#/perfil" />
      <main className="scroll" style={{ paddingTop: 8 }}>
        {share && !share.granted && (
          <section className="card" style={{ background: 'var(--peach)', borderColor: 'transparent' }}>
            <p style={{ margin: 0, fontSize: 14 }}>O compartilhamento dos seus dados está desligado: sua equipe não vê nada. <a href="#/privacidade">Ligar em Privacidade</a>.</p>
          </section>
        )}

        <section aria-label="Profissionais da equipe" className="card list">
          <h2 className="h2s" style={{ margin: '4px 0' }}>Quem acompanha você</h2>
          {team === null && <p className="note" style={{ paddingBottom: 8 }}>Carregando…</p>}
          {team?.length === 0 && <p className="note" style={{ paddingBottom: 8 }}>Ninguém ainda. Adicione abaixo o médico, a nutricionista ou outro profissional que acompanha você.</p>}
          {team?.map((t) => (
            <div key={t.professional_id} className="kv" style={{ alignItems: 'center' }}>
              <span className="k" style={{ flex: 1, color: 'var(--ink)' }}>
                <strong>{[t.title, t.name].filter(Boolean).join(' ')}</strong><br />
                <span className="small muted">{[t.specialty, t.council].filter(Boolean).join(' · ')}{t.verified ? '' : ' · aguardando verificação da clínica'}</span>
              </span>
              <button type="button" className="btn ghost" style={{ minHeight: 36, padding: '0 12px', fontSize: 13 }} onClick={() => remove(t)} aria-label={'Remover ' + t.name}>Remover</button>
            </div>
          ))}
        </section>

        <section aria-label="Adicionar profissional" className="card" style={{ gap: 12 }}>
          <h2 className="h2s">Adicionar profissional</h2>
          <p className="note">Busque pelo registro no conselho, que o profissional pode informar a você.</p>
          <form onSubmit={search} style={{ display: 'flex', flexDirection: 'column', gap: 10 }} noValidate>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr 0.9fr', gap: 8 }}>
              <Field id="e-council" label="Conselho">
                <select id="e-council" className="input" value={q.council} onChange={(e) => setQ({ ...q, council: e.target.value })}>{COUNCILS.map((c) => <option key={c}>{c}</option>)}</select>
              </Field>
              <Field id="e-number" label="Nº registro"><input id="e-number" className="input" inputMode="numeric" value={q.number} onChange={(e) => setQ({ ...q, number: e.target.value.replace(/\D/g, '').slice(0, 8) })} /></Field>
              <Field id="e-uf" label="UF">
                <select id="e-uf" className="input" value={q.uf} onChange={(e) => setQ({ ...q, uf: e.target.value })}>{UFS.map((u) => <option key={u}>{u}</option>)}</select>
              </Field>
            </div>
            <button type="submit" className="btn" disabled={busy}>{busy ? 'Buscando…' : 'Buscar'}</button>
          </form>
          {error && <p className="error" role="alert">{error}</p>}
          {found && (
            <div className="card" style={{ background: 'var(--cream)', gap: 8 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{[found.title, found.name].filter(Boolean).join(' ')}</span>
              <span className="small muted">{found.specialty || 'Especialidade não informada'}{found.verified ? ' · registro conferido pela clínica' : ' · registro ainda não conferido pela clínica'}</span>
              <p className="note">Ao adicionar, este profissional passa a ver seus dados de saúde (exames, medições, rotina e humor). Suas conversas com o Light continuam privadas. Você pode remover quando quiser.</p>
              <button type="button" className="btn" onClick={add}><Icon.plus />Adicionar à minha equipe</button>
            </div>
          )}
        </section>
        <p className="row note" style={{ gap: 6, alignItems: 'flex-start' }}><Icon.lock />Cada vez que alguém da equipe abre seus dados, fica registrado em Privacidade.</p>
      </main>
    </div>
  );
}
