import { useState } from 'react';
import { useStore, firstName } from '../store.jsx';
import { Avatar, Icon, Ring } from '../components/ui.jsx';
import { useCarteira } from '../carteira.js';
import { ageFrom } from '../format.js';
import { apptDM, greeting } from '../data.js';

const FILTERS = [['todos', 'Todos'], ['atencao', 'Precisam de atenção'], ['semana', 'Consulta na semana'], ['sem', 'Sem retorno']];
const LEVEL = { alta: { bg: 'var(--peach)', fg: 'var(--peach-ink)' }, media: { bg: '#F6EBC8', fg: '#7A5A0E' }, baixa: { bg: 'var(--beige)', fg: 'var(--olive-dk)' } };

export default function Pacientes() {
  const { user } = useStore();
  const [q, setQ] = useState('');
  const [f, setF] = useState('todos');
  const { list: all, loading, error } = useCarteira(user);
  const waiting = user.cloud && !user.pro?.verified;
  const in7 = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const list = all.filter((p) => {
    if (q && !p.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (f === 'atencao') return p.alerts.some((a) => a.level !== 'baixa');
    if (f === 'semana') return p.next && p.next.date <= in7;
    if (f === 'sem') return !p.next;
    return true;
  });
  const scored = all.filter((p) => p.hs.score != null);
  const avg = scored.length ? Math.round(scored.reduce((s, p) => s + p.hs.score, 0) / scored.length) : null;
  const attention = all.filter((p) => p.alerts.some((a) => a.level === 'alta')).length;
  const week = all.filter((p) => p.next && p.next.date <= in7).length;

  return (
    <div className="screen">
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'calc(28px + var(--safe-top)) 20px 12px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span className="eyebrow">Carteira de pacientes</span>
          <h1 className="h1">{greeting()}, {[user.pro?.title, firstName(user.name)].filter(Boolean).join(' ')}</h1>
        </div>
        <a href="#/perfil" aria-label="Abrir perfil" style={{ textDecoration: 'none', color: 'var(--ink)' }}><Avatar user={user} size={48} fontSize={17} /></a>
      </header>
      <main className="scroll tight">
        <section aria-label="Resumo da carteira" className="grid3">
          <div className="stat"><span className="k">Pacientes</span><span className="v">{all.length}</span><span className="k">ativos</span></div>
          <div className="stat"><span className="k">Score médio</span><span className="v">{avg ?? '—'}</span><span className="k">de 100</span></div>
          <div className="stat" style={attention ? { background: 'var(--peach)' } : undefined}><span className="k">Atenção</span><span className="v">{attention}</span><span className="k">{week} consulta{week === 1 ? '' : 's'} na semana</span></div>
        </section>

        <label htmlFor="busca" className="sr-only">Buscar paciente</label>
        <input id="busca" className="input" type="search" placeholder="Buscar paciente pelo nome" value={q} onChange={(e) => setQ(e.target.value)} />
        <div role="tablist" aria-label="Filtro" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
          {FILTERS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={f === k} className={'chip round' + (f === k ? ' on' : '')} style={{ flexShrink: 0, minHeight: 36 }} onClick={() => setF(k)}>{l}</button>)}
        </div>

        {list.map((p) => (
          <a key={p.id} href={'#/paciente?id=' + encodeURIComponent(p.id)} className="card" style={{ textDecoration: 'none', color: 'inherit', gap: 10 }}>
            <div className="row" style={{ gap: 12 }}>
              <Avatar user={p} size={44} fontSize={15} />
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 16, fontWeight: 600 }}>{p.name}</span>
                <span className="small muted">{[(p.age || ageFrom(p.birth)) && (p.age || ageFrom(p.birth)) + ' anos', p.plan, p.next ? `retorno ${apptDM(p.next)} ${p.next.time}` : null].filter(Boolean).join(' · ')}</span>
              </div>
              <div style={{ position: 'relative', width: 48, height: 48, flexShrink: 0 }}>
                <Ring pct={p.hs.score || 0} size={48} width={3} label={`Health Score ${p.hs.score ?? 'sem dados'}`} />
                <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 600, color: p.hs.band?.color }}>{p.hs.score ?? '—'}</span>
              </div>
            </div>
            {p.alerts.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {p.alerts.map((a) => <span key={a.text} className="pill" style={{ background: LEVEL[a.level].bg, color: LEVEL[a.level].fg }}>{a.text}</span>)}
              </div>
            )}
          </a>
        ))}
        {loading && <p className="note" role="status">Carregando pacientes…</p>}
        {error && <p className="error" role="alert">{error}</p>}
        {waiting && (
          <section className="card" style={{ background: 'var(--peach)', borderColor: 'transparent' }}>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45 }}><strong>Seu registro está aguardando verificação.</strong> A clínica confere o {user.pro?.council} {user.pro?.number}/{user.pro?.uf} e libera o acesso. Até lá, os pacientes podem adicionar você à equipe, mas os dados deles ainda não aparecem aqui.</p>
          </section>
        )}
        {!loading && !list.length && (
          <div className="card" style={{ alignItems: 'center', textAlign: 'center' }}>
            <Icon.people />
            <p style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{all.length ? 'Nenhum paciente neste filtro' : 'Sua carteira está vazia'}</p>
            <p className="note">{all.length ? 'Tente outro filtro ou busca.' : user.cloud ? `Os pacientes aparecem aqui quando adicionam você em Perfil → Minha equipe, buscando pelo seu registro (${user.pro?.council} ${user.pro?.number}/${user.pro?.uf}), e autorizam o compartilhamento dos dados.` : 'Os pacientes aparecem aqui quando se vinculam a você e autorizam o compartilhamento dos dados.'}</p>
          </div>
        )}
        <p className="row note" style={{ gap: 6, alignItems: 'flex-start' }}><Icon.lock />Você vê apenas pacientes que autorizaram o compartilhamento. Cada acesso fica registrado para o paciente (LGPD).</p>
      </main>
    </div>
  );
}
