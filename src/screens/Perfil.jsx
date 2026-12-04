import { useRef, useState } from 'react';
import { useStore, useScreen, displayName } from '../store.jsx';
import { Avatar, Field, Icon, SwitchRow } from '../components/ui.jsx';
import { compressImage, blobToDataURL } from '../files.js';
import { maskDate, validBirth, ageFrom, maskCPF, validCPF, hideCPF, maskPhone, validPhone, maskHeight, BLOOD_TYPES, COUNCILS, UFS } from '../format.js';

const PREFS = [
  { id: 'meds', label: 'Lembretes de medicação', hint: 'Notificação no horário de cada dose', def: true },
  { id: 'appts', label: 'Lembretes de consulta', hint: '24 h e 2 h antes', def: true },
];

function KV({ k, v }) {
  return <div className="kv"><span className="k">{k}</span><span className={'v' + (v ? '' : ' empty')}>{v || 'Não informado'}</span></div>;
}

/* Formulário de edição: um por seção */
function EditSection({ title, fields, initial, validate, onSave, onCancel }) {
  const [f, setF] = useState(initial);
  const [err, setErr] = useState({});
  const submit = (e) => {
    e.preventDefault();
    const errs = validate ? validate(f) : {};
    setErr(errs);
    if (Object.keys(errs).length === 0) onSave(f);
  };
  return (
    <form className="card" onSubmit={submit} style={{ gap: 14 }} noValidate>
      <h2 className="h2s">{title}</h2>
      {fields.map((fd) => (
        <Field key={fd.k} id={'e-' + fd.k} label={fd.label} hint={fd.hint} error={err[fd.k]}>
          {fd.options ? (
            <select id={'e-' + fd.k} className="input" value={f[fd.k] || ''} onChange={(e) => setF({ ...f, [fd.k]: e.target.value })}>
              <option value="">Selecione</option>
              {fd.options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          ) : fd.area ? (
            <textarea id={'e-' + fd.k} className="input" rows={2} value={f[fd.k] || ''} placeholder={fd.ph} onChange={(e) => setF({ ...f, [fd.k]: e.target.value })} />
          ) : (
            <input id={'e-' + fd.k} className="input" value={f[fd.k] || ''} placeholder={fd.ph} inputMode={fd.mode} autoComplete={fd.ac || 'off'}
              onChange={(e) => setF({ ...f, [fd.k]: fd.mask ? fd.mask(e.target.value) : e.target.value })} />
          )}
        </Field>
      ))}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn ghost flex1" onClick={onCancel}>Cancelar</button>
        <button type="submit" className="btn flex1">Salvar</button>
      </div>
    </form>
  );
}

function Section({ title, onEdit, children, note }) {
  return (
    <section className="card list" style={{ padding: '6px 16px' }}>
      <div className="between" style={{ margin: '8px 0 0' }}>
        <h2 className="h2s">{title}</h2>
        {onEdit && <button type="button" onClick={onEdit} style={{ background: 'none', border: 'none', fontSize: 13, fontWeight: 600, minHeight: 36, padding: '0 0 0 12px' }}>Editar</button>}
      </div>
      {children}
      {note && <p className="note" style={{ padding: '4px 0 12px' }}>{note}</p>}
    </section>
  );
}

export default function Perfil() {
  const { user, updateUser, logout, resetData, showToast } = useStore();
  const [prefs, setPrefs] = useScreen('prefs');
  const [editing, setEditing] = useState(null);
  const fileRef = useRef(null);
  const isPro = user.role === 'profissional';
  const p = user.profile || {};
  const h = user.health || {};
  const em = user.emergency || {};
  const pro = user.pro || {};
  const shareConsent = [...(user.consents || [])].reverse().find((c) => c.type === 'dados_saude');

  const save = (key, label) => (vals) => {
    updateUser((u) => (key === 'root' ? { ...u, name: vals.name.trim() } : { ...u, [key]: { ...(u[key] || {}), ...vals } }));
    setEditing(null);
    showToast(label + ' atualizado.');
  };

  const onPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const blob = await compressImage(file, 320, 0.85, true);
      updateUser({ photo: await blobToDataURL(blob) });
      showToast('Foto atualizada.');
    } catch (err) { showToast(err.message); }
  };

  const setShare = (v) => updateUser((u) => ({ ...u, consents: [...(u.consents || []), { type: 'dados_saude', version: '2026-12-v1', granted: v, at: new Date().toISOString() }] }));

  const age = ageFrom(p.birth);
  const since = new Date(user.createdAt || Date.now()).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).replace(' de ', '/');

  const personalFields = [
    { k: 'name', label: 'Nome completo', ac: 'name' },
    { k: 'birth', label: 'Data de nascimento', ph: 'dd/mm/aaaa', mask: maskDate, mode: 'numeric', ac: 'bday' },
    ...(isPro ? [] : [{ k: 'cpf', label: 'CPF', ph: '000.000.000-00', mask: maskCPF, mode: 'numeric', hint: 'Guardado com criptografia; na tela aparece mascarado.' }]),
    { k: 'phone', label: 'Celular com DDD', ph: '(00) 00000-0000', mask: maskPhone, mode: 'tel', ac: 'tel' },
    { k: 'city', label: 'Cidade', ph: 'Cidade – UF', ac: 'address-level2' },
    ...(isPro ? [] : [{ k: 'job', label: 'Profissão' }]),
  ];
  const validatePersonal = (f) => {
    const e = {};
    if (!f.name || f.name.trim().length < 3) e.name = 'Informe o nome completo.';
    if (f.birth && !validBirth(f.birth)) e.birth = 'Data inválida. Use dd/mm/aaaa.';
    if (f.cpf && !f.cpf.startsWith('•') && !validCPF(f.cpf)) e.cpf = 'CPF inválido. Confira os números.';
    if (f.phone && !validPhone(f.phone)) e.phone = 'Informe DDD + número, ex.: (19) 99876-5421.';
    return e;
  };

  return (
    <div className="screen">
      <main className="scroll" style={{ paddingTop: 'calc(20px + var(--safe-top))' }}>
        <a href="#/" className="back" aria-label="Voltar" style={{ marginLeft: -12 }}><Icon.back /></a>
        <header style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, paddingBottom: 4, textAlign: 'center' }}>
          <button type="button" onClick={() => fileRef.current?.click()} aria-label="Alterar foto" style={{ position: 'relative', background: 'none', border: 'none', padding: 0 }}>
            <Avatar user={user} size={96} serif fontSize={40} />
            <span style={{ position: 'absolute', right: -2, bottom: -2, width: 34, height: 34, borderRadius: 17, background: '#fff', border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(22,21,18,0.12)' }}>
              <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#161512" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
            </span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
          {user.photo && <button type="button" onClick={() => updateUser({ photo: null })} style={{ background: 'none', border: 'none', fontSize: 12, color: 'var(--olive)', padding: 4 }}>Remover foto</button>}
          <span className="eyebrow">{isPro ? 'Profissional de saúde' : 'Paciente Realure'}</span>
          <h1 className="h1" style={{ fontSize: 32 }}>{displayName(user)}</h1>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>
            {isPro ? `${pro.specialty || 'Especialidade não informada'}${pro.number ? ` · ${pro.council} ${pro.number}/${pro.uf}` : ''}` : `Paciente desde ${user.demo ? 'junho/2026' : since}${p.city ? ' · ' + p.city.split(' – ')[0] : ''}`}
          </p>
          {isPro && user.cloud && !pro.verified && <p className="pill" style={{ background: 'var(--peach)', color: 'var(--peach-ink)', margin: '4px 0 0' }}>Registro aguardando verificação da clínica</p>}
        </header>

        {editing === 'personal' ? (
          <EditSection title="Dados pessoais" fields={personalFields} initial={{ name: user.name, ...p }} validate={validatePersonal}
            onSave={(v) => { const { name, ...rest } = v; updateUser((u) => ({ ...u, name: name.trim(), profile: { ...(u.profile || {}), ...rest } })); setEditing(null); showToast('Dados pessoais atualizados.'); }}
            onCancel={() => setEditing(null)} />
        ) : (
          <Section title="Dados pessoais" onEdit={() => setEditing('personal')}>
            <KV k="Data de nascimento" v={p.birth ? p.birth + (age != null ? ` (${age} anos)` : '') : ''} />
            {!isPro && <KV k="CPF" v={hideCPF(p.cpf)} />}
            <KV k="Celular" v={p.phone} />
            <KV k="E-mail" v={user.email} />
            <KV k="Cidade" v={p.city} />
            {!isPro && <KV k="Profissão" v={p.job} />}
          </Section>
        )}

        {isPro && (editing === 'pro' ? (
          <EditSection title="Registro profissional" initial={pro} onCancel={() => setEditing(null)} onSave={save('pro', 'Registro')}
            validate={(f) => (f.number && !/^\d{3,8}$/.test(f.number) ? { number: 'Somente números.' } : {})}
            fields={[{ k: 'title', label: 'Tratamento', options: ['Dr.', 'Dra.', 'Nutri.', 'Psic.', 'Enf.', 'Prof.'] }, { k: 'council', label: 'Conselho', options: COUNCILS }, { k: 'number', label: 'Número do registro', mode: 'numeric' }, { k: 'uf', label: 'UF', options: UFS }, { k: 'specialty', label: 'Especialidade' }]} />
        ) : (
          <Section title="Registro profissional" onEdit={() => setEditing('pro')}>
            <KV k="Conselho" v={pro.council && pro.number ? `${pro.council} ${pro.number}/${pro.uf || ''}` : ''} />
            <KV k="Especialidade" v={pro.specialty} />
          </Section>
        ))}

        {!isPro && (editing === 'health' ? (
          <EditSection title="Dados de saúde" initial={h} onCancel={() => setEditing(null)} onSave={save('health', 'Dados de saúde')}
            validate={(f) => { const v = parseFloat((f.height || '').replace(',', '.')); return f.height && !(v >= 1 && v <= 2.3) ? { height: 'Informe em metros, ex.: 1,64.' } : {}; }}
            fields={[
              { k: 'height', label: 'Altura (m)', ph: '1,64', mask: maskHeight, mode: 'numeric' },
              { k: 'blood', label: 'Tipo sanguíneo', options: BLOOD_TYPES },
              { k: 'allergies', label: 'Alergias', area: true, ph: 'Medicamentos, alimentos… ou "Nenhuma"' },
              { k: 'conditions', label: 'Condições prévias', area: true, ph: 'Ex.: hipertensão, hipotireoidismo' },
              { k: 'insurance', label: 'Convênio', ph: 'Particular ou nome do convênio' },
            ]} />
        ) : (
          <Section title="Dados de saúde" onEdit={() => setEditing('health')}>
            <KV k="Altura" v={h.height ? h.height + ' m' : ''} />
            <KV k="Tipo sanguíneo" v={h.blood} />
            <KV k="Alergias" v={h.allergies} />
            <KV k="Condições prévias" v={h.conditions} />
            <KV k="Convênio" v={h.insurance} />
          </Section>
        ))}

        {!isPro && (editing === 'emergency' ? (
          <EditSection title="Contato de emergência" initial={em} onCancel={() => setEditing(null)} onSave={save('emergency', 'Contato de emergência')}
            validate={(f) => (f.phone && !validPhone(f.phone) ? { phone: 'Informe DDD + número.' } : {})}
            fields={[{ k: 'name', label: 'Nome' }, { k: 'relation', label: 'Parentesco ou relação', ph: 'Ex.: cônjuge, mãe' }, { k: 'phone', label: 'Celular com DDD', ph: '(00) 00000-0000', mask: maskPhone, mode: 'tel' }]} />
        ) : (
          <Section title="Contato de emergência" onEdit={() => setEditing('emergency')}>
            <KV k="Nome" v={em.name ? em.name + (em.relation ? ' · ' + em.relation.toLowerCase() : '') : ''} />
            <KV k="Celular" v={em.phone} />
          </Section>
        ))}

        <section aria-label="Preferências" className="card list" style={{ padding: '6px 16px' }}>
          <h2 className="h2s" style={{ margin: '12px 0 4px' }}>Preferências e privacidade</h2>
          {!isPro && PREFS.map((d) => {
            const on = prefs[d.id] === undefined ? d.def : prefs[d.id];
            return <SwitchRow key={d.id} label={d.label} hint={d.hint} on={on} onChange={(v) => setPrefs({ [d.id]: v })} />;
          })}
          {!isPro && <SwitchRow label="Compartilhar dados com minha equipe" hint={shareConsent ? `Consentimento LGPD ${shareConsent.granted ? 'dado' : 'revogado'} em ${new Date(shareConsent.at).toLocaleDateString('pt-BR')}` : 'Medições, humor, exames e fotos'} on={!!shareConsent?.granted} onChange={setShare} />}
          <p className="note" style={{ padding: '8px 0 12px' }}>
            {isPro ? 'Você vê apenas pacientes que autorizaram o compartilhamento com a equipe. Cada acesso a dados de pacientes é registrado.' : 'Sem o compartilhamento, sua equipe não vê seus registros no app. Você pode mudar quando quiser.'}
          </p>
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {(isPro ? [] : [['#/equipe', 'Minha equipe de cuidado'], ['#/dispositivos', 'Anel e relógio conectados'], ['#/plano', 'Meus planos'], ['#/objetivos', 'Meus objetivos']]).concat([['#/privacidade', 'Privacidade e meus dados (LGPD)']]).map(([href, label]) => (
            <a key={href} href={href} className="between" style={{ minHeight: 48, padding: '0 16px', borderRadius: 14, background: '#fff', border: '1px solid var(--line)', textDecoration: 'none', fontSize: 15, fontWeight: 500 }}>{label}<Icon.chevron /></a>
          ))}
          {!isPro && (
            <button type="button" className="btn lg" style={{ background: 'transparent', color: 'var(--olive)', fontWeight: 500 }}
              onClick={() => { if (confirm(user.cloud ? 'Apagar seus registros (água, humor, treinos, agendamentos, exames lançados…)? Sua conta continua ativa.' : 'Apagar seus registros (água, humor, treinos, agendamentos, exames lançados…) deste aparelho?')) { resetData(); showToast('Registros apagados.'); } }}>
              {user.cloud ? 'Apagar meus registros' : 'Apagar meus registros deste aparelho'}
            </button>
          )}
          <button type="button" className="btn lg" style={{ background: 'transparent', color: '#A12D2D' }} onClick={logout}>Sair da conta</button>
        </div>
        <p className="note" style={{ textAlign: 'center' }}>realure · versão de teste {__APP_VERSION__}</p>
      </main>
    </div>
  );
}
