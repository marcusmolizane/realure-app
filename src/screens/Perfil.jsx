import { useState } from 'react';
import { useStore, useScreen, initials } from '../store.jsx';
import { Icon, SwitchRow } from '../components/ui.jsx';

const DEMO_PROFILE = { birth: '14/03/1984', phone: '(19) 9 ••••-••21', city: 'São João da Boa Vista – SP', job: 'Arquiteta' };
const FIELDS = [
  ['birth', 'Data de nascimento', 'dd/mm/aaaa'],
  ['phone', 'Celular', '(00) 0 0000-0000'],
  ['city', 'Cidade', 'Cidade – UF'],
  ['job', 'Profissão', ''],
];
const PREFS = [
  { id: 'meds', label: 'Lembretes de medicação', hint: 'Notificação no horário de cada dose', def: true },
  { id: 'appts', label: 'Lembretes de consulta', hint: '24 h e 2 h antes', def: true },
  { id: 'share', label: 'Compartilhar dados com a equipe', hint: 'Medições, humor e exames', def: true },
];

function age(birth) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(birth || '');
  if (!m) return '';
  const b = new Date(+m[3], +m[2] - 1, +m[1]);
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--;
  return a > 0 && a < 130 ? ` (${a} anos)` : '';
}

export default function Perfil() {
  const { user, updateUser, logout, resetData, showToast } = useStore();
  const [prefs, setPrefs] = useScreen('prefs');
  const [editing, setEditing] = useState(false);
  const profile = { ...(user.demo ? DEMO_PROFILE : {}), ...(user.profile || {}) };
  const [form, setForm] = useState({});

  const startEdit = () => { setForm({ name: user.name, ...profile }); setEditing(true); };
  const save = (e) => {
    e.preventDefault();
    if (!form.name || form.name.trim().length < 2) return showToast('Informe seu nome.');
    const { name, ...rest } = form;
    updateUser({ name: name.trim(), profile: rest });
    setEditing(false);
    showToast('Cadastro atualizado.');
  };

  const since = new Date(user.createdAt || Date.now()).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).replace(' de ', '/');
  const personal = [
    ['Data de nascimento', profile.birth ? profile.birth + age(profile.birth) : null],
    ['CPF', user.demo ? '•••.•••.•••-12' : null],
    ['Celular', profile.phone],
    ['E-mail', user.email],
    ['Cidade', profile.city],
    ['Profissão', profile.job],
  ];
  const health = [['Altura', '1,64 m'], ['Tipo sanguíneo', 'O+'], ['Alergias', 'Nenhuma informada'], ['Condições prévias', 'Ver prontuário'], ['Convênio', 'Particular']];

  return (
    <div className="screen">
      <main className="scroll" style={{ paddingTop: 'calc(20px + var(--safe-top))' }}>
        <a href="#/" className="back" aria-label="Voltar" style={{ marginLeft: -12 }}><Icon.back /></a>
        <header style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, paddingBottom: 4, textAlign: 'center' }}>
          <div aria-hidden="true" className="avatar serif" style={{ width: 80, height: 80, fontSize: 36 }}>{initials(user.name)}</div>
          <span className="eyebrow">Paciente Realure</span>
          <h1 className="h1" style={{ fontSize: 32 }}>{user.name}</h1>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>
            Paciente desde {user.demo ? 'junho/2026' : since}{profile.city ? ' · ' + profile.city.split(' – ')[0] : ''}
          </p>
          {!editing && <button type="button" className="btn ghost sm" style={{ borderRadius: 999, marginTop: 4, padding: '0 18px', fontSize: 14 }} onClick={startEdit}>Editar cadastro</button>}
        </header>

        {editing ? (
          <form className="card" onSubmit={save} style={{ gap: 14 }}>
            <h2 className="h2s">Editar cadastro</h2>
            <div className="field">
              <label htmlFor="p-name">Nome completo</label>
              <input id="p-name" className="input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            {FIELDS.map(([k, label, ph]) => (
              <div className="field" key={k}>
                <label htmlFor={'p-' + k}>{label}</label>
                <input id={'p-' + k} className="input" placeholder={ph} value={form[k] || ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn ghost flex1" onClick={() => setEditing(false)}>Cancelar</button>
              <button type="submit" className="btn flex1">Salvar</button>
            </div>
          </form>
        ) : (
          <section aria-label="Dados pessoais" className="card list" style={{ padding: '6px 16px' }}>
            <h2 className="h2s" style={{ margin: '12px 0 4px' }}>Dados pessoais</h2>
            {personal.map(([k, v]) => (
              <div key={k} className="between sep-row" style={{ gap: 12 }}>
                <span className="muted" style={{ fontSize: 14 }}>{k}</span>
                <span style={{ fontSize: 14, fontWeight: 500, textAlign: 'right', color: v ? 'var(--ink)' : '#8F8A70' }}>{v || 'Não informado'}</span>
              </div>
            ))}
          </section>
        )}

        <section aria-label="Dados de saúde" className="card list" style={{ padding: '6px 16px' }}>
          <h2 className="h2s" style={{ margin: '12px 0 4px' }}>Dados de saúde</h2>
          {health.map(([k, v]) => (
            <div key={k} className="between sep-row" style={{ gap: 12 }}>
              <span className="muted" style={{ fontSize: 14 }}>{k}</span>
              <span style={{ fontSize: 14, fontWeight: 500, textAlign: 'right' }}>{v}</span>
            </div>
          ))}
          <p className="note" style={{ padding: '4px 0 12px' }}>Dados ilustrativos nesta versão de teste.</p>
        </section>

        {user.demo && (
          <section aria-label="Contato de emergência" className="card" style={{ gap: 4 }}>
            <h2 className="h2s" style={{ marginBottom: 4 }}>Contato de emergência</h2>
            <span style={{ fontSize: 15, fontWeight: 500 }}>Marcos Souza · cônjuge</span>
            <span className="muted" style={{ fontSize: 14 }}>(19) 9 ••••-••48</span>
          </section>
        )}

        <section aria-label="Preferências" className="card list" style={{ padding: '6px 16px' }}>
          <h2 className="h2s" style={{ margin: '12px 0 4px' }}>Preferências e privacidade</h2>
          {PREFS.map((d) => {
            const on = prefs[d.id] === undefined ? d.def : prefs[d.id];
            return <SwitchRow key={d.id} label={d.label} hint={d.hint} on={on} onChange={(v) => setPrefs({ [d.id]: v })} />;
          })}
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[['#/dispositivos', 'Anel e relógio conectados'], ['#/plano', 'Meus planos'], ['#/objetivos', 'Meus objetivos']].map(([href, label]) => (
            <a key={href} href={href} className="between" style={{ minHeight: 48, padding: '0 16px', borderRadius: 14, background: '#fff', border: '1px solid var(--line)', textDecoration: 'none', fontSize: 15, fontWeight: 500 }}>{label}<Icon.chevron /></a>
          ))}
          <button type="button" className="btn lg" style={{ background: 'transparent', color: 'var(--olive)', fontWeight: 500 }}
            onClick={() => { if (confirm('Apagar seus registros (água, humor, treinos, agendamentos…) deste aparelho?')) { resetData(); showToast('Registros apagados.'); } }}>
            Apagar meus registros deste aparelho
          </button>
          <button type="button" className="btn lg" style={{ background: 'transparent', color: '#A12D2D' }} onClick={logout}>Sair da conta</button>
        </div>
        <p className="note" style={{ textAlign: 'center' }}>realure · ecossistema de bem-estar · versão de teste 0.1</p>
      </main>
    </div>
  );
}
