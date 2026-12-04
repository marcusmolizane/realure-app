import { useEffect, useState } from 'react';
import { useScreen, useStore } from '../store.jsx';
import { Avatar, Icon, Ring, TopBack } from '../components/ui.jsx';
import { useCarteira, logAccess } from '../carteira.js';
import { PillarList, ScoreTrend } from './Score.jsx';
import { TrendChart } from './Exames.jsx';
import { ANALYTE, ANALYTES, fmtDate, fmtVal, labSeries, labStatus } from '../clinical.js';
import { scoreHistory } from '../patient.js';
import { apptDM } from '../data.js';
import { ageFrom } from '../format.js';

const STATUS = { low: 'Abaixo', high: 'Acima', ok: 'Na faixa' };

export default function Paciente() {
  const { user } = useStore();
  const id = new URLSearchParams(location.hash.split('?')[1] || '').get('id') || '';
  const { list, loading } = useCarteira(user);
  const p = list.find((x) => x.id === id);
  const data = p?.data || null;
  const [notes, setNotes] = useScreen('proNotes');
  const [draft, setDraft] = useState('');
  const [sel, setSel] = useState(null);

  useEffect(() => { if (p) logAccess(p.id, user, !!p.cloud); }, [p?.id]); // eslint-disable-line

  if (!p) {
    return (
      <div className="screen">
        <TopBack eyebrow="Carteira" title="Paciente" back="#/" />
        <main className="scroll"><p className="note" role="status">{loading ? 'Carregando…' : 'Paciente não encontrado ou sem autorização de compartilhamento.'}</p></main>
      </div>
    );
  }

  const series = data ? labSeries(data.labs, { demo: !!p.user?.demo }) : Object.fromEntries(p.snap.labs.map((l) => [l.analyte, [l]]));
  const latest = ANALYTES.filter((a) => series[a.id]).map((a) => ({ a, list: series[a.id], last: series[a.id].at(-1) }));
  const off = latest.filter((x) => labStatus(x.a.id, x.last.value) !== 'ok');
  const hist = data ? scoreHistory(p.user, data) : [];
  const docs = data?.labs?.docs || [];
  const photos = (data?.bodyPhotos?.items || []).length;
  const moods = Object.entries(data?.mood || {}).sort().slice(-7);
  const myNotes = (notes[p.id] || []);
  const age = p.age || ageFrom(p.birth);
  const selA = sel && ANALYTE[sel];

  const addNote = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setNotes((n) => ({ ...n, [p.id]: [{ at: new Date().toISOString(), text: draft.trim() }, ...(n[p.id] || [])] }));
    setDraft('');
  };

  return (
    <div className="screen">
      <TopBack eyebrow="Carteira de pacientes" title={p.name.split(' ').slice(0, 2).join(' ')} back="#/" />
      <main className="scroll" style={{ paddingTop: 8 }}>
        <section className="hero" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar user={p} size={56} fontSize={20} />
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 17, fontWeight: 600 }}>{p.name}</span>
            <span className="muted" style={{ fontSize: 13 }}>{[age && age + ' anos', p.plan].filter(Boolean).join(' · ')}</span>
            <span className="muted" style={{ fontSize: 13 }}>{p.next ? `Próxima: ${p.next.title} · ${apptDM(p.next)} às ${p.next.time}` : 'Sem retorno marcado'}</span>
          </div>
          <div style={{ position: 'relative', width: 64, height: 64, flexShrink: 0 }}>
            <Ring pct={p.hs.score || 0} size={64} width={3} label={`Health Score ${p.hs.score ?? 'sem dados'}`} />
            <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 600 }}>{p.hs.score ?? '—'}</span>
          </div>
        </section>

        {p.alerts.length > 0 && (
          <section aria-label="Alertas" className="card" style={{ background: 'var(--peach)', borderColor: 'transparent', gap: 6 }}>
            <h2 className="h2s" style={{ color: 'var(--peach-ink)' }}>Pontos de atenção</h2>
            {p.alerts.map((a) => <span key={a.text} className="row" style={{ fontSize: 14, gap: 6 }}><Icon.alert />{a.text}</span>)}
          </section>
        )}

        <section aria-label="Health Score por pilar" className="card" style={{ paddingBottom: 6 }}>
          <div className="between" style={{ alignItems: 'baseline' }}>
            <h2 className="h2">Health Score</h2>
            <span className="small muted">{p.hs.band?.label} · cobertura {p.hs.coverage}%</span>
          </div>
          {hist.length > 1 && <ScoreTrend points={hist} height={100} />}
          <PillarList hs={p.hs} links={false} />
        </section>

        <section aria-label="Exames" className="card">
          <div className="between" style={{ alignItems: 'baseline' }}>
            <h2 className="h2">Exames</h2>
            <span className="small muted">{off.length} fora · {latest.length} indicadores</span>
          </div>
          <div className="list">
            {[...off, ...latest.filter((x) => !off.includes(x))].map(({ a, list, last }) => {
              const st = labStatus(a.id, last.value);
              return (
                <button key={a.id} type="button" className="kv" onClick={() => setSel(sel === a.id ? null : a.id)} aria-expanded={sel === a.id}
                  style={{ background: 'none', border: 'none', borderBottom: '1px solid var(--line-soft)', width: '100%', font: 'inherit', color: 'inherit', textAlign: 'left' }}>
                  <span className="k">{a.name}{list.length > 1 ? ` · antes ${fmtVal(list.at(-2).value)}` : ''}</span>
                  <span className="v">{fmtVal(last.value)} {a.unit} <span className={'pill' + (st !== 'ok' ? ' peach' : '')} style={{ padding: '2px 6px', marginLeft: 4 }}>{STATUS[st]}</span></span>
                </button>
              );
            })}
          </div>
          {selA && series[sel].length > 1 && <div style={{ background: 'var(--cream)', borderRadius: 14, padding: 10 }}><TrendChart a={selA} points={series[sel]} height={130} /></div>}
          {docs.length > 0 && <p className="note">{docs.length} laudo{docs.length > 1 ? 's' : ''} enviado{docs.length > 1 ? 's' : ''} pelo paciente{docs.filter((d) => d.status !== 'lido').length ? ` · ${docs.filter((d) => d.status !== 'lido').length} aguardando leitura` : ''}.</p>}
        </section>

        <section aria-label="Rotina" className="grid2">
          <div className="stat"><span className="k">Sono (média)</span><span className="v">{p.snap.sleep ? (p.snap.sleep.hours.reduce((a, b) => a + b, 0) / p.snap.sleep.hours.length).toFixed(1).replace('.', ',') + ' h' : '—'}</span><span className="d">{p.snap.sleep ? 'pontuação ' + p.snap.sleep.score : 'sem anel ou relógio'}</span></div>
          <div className="stat"><span className="k">Movimento</span><span className="v">{p.snap.activity ? p.snap.activity.minutes + ' min' : '—'}</span><span className="d">{p.snap.activity ? p.snap.activity.workouts + ' treinos na semana' : 'sem treinos registrados'}</span></div>
          <div className="stat"><span className="k">Hidratação</span><span className="v">{p.snap.water.days.filter((d) => d.ml >= p.snap.water.goal).length}/7</span><span className="d">dias na meta</span></div>
          <div className="stat"><span className="k">Corpo</span><span className="v">{p.snap.body ? String(p.snap.body.fat).replace('.', ',') + '%' : '—'}</span><span className="d">{p.snap.body ? 'gordura · cintura ' + String(p.snap.body.waist).replace('.', ',') + ' cm' : 'sem avaliação lançada'}</span></div>
        </section>

        {moods.length > 0 && (
          <section aria-label="Humor" className="card">
            <h2 className="h2s">Humor registrado</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{moods.map(([d, m]) => <span key={d} className="pill">{fmtDate(d).slice(0, 5)} · {m.value}</span>)}</div>
          </section>
        )}
        {photos > 0 && <p className="note">O paciente tem {photos} foto{photos > 1 ? 's' : ''} de antes e depois. As fotos ficam privadas com o paciente.</p>}

        <section aria-label="Anotações privadas" className="card">
          <h2 className="h2s">Suas anotações</h2>
          <form onSubmit={addNote} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label htmlFor="nota" className="sr-only">Nova anotação</label>
            <textarea id="nota" className="input" rows={3} placeholder="Visível só para você e a equipe clínica" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button type="submit" className="btn" disabled={!draft.trim()}>Salvar anotação</button>
          </form>
          {myNotes.map((n) => (
            <div key={n.at} style={{ borderTop: '1px solid var(--line-soft)', paddingTop: 8 }}>
              <span className="small muted">{new Date(n.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span>
              <p style={{ margin: '2px 0 0', fontSize: 14, whiteSpace: 'pre-wrap' }}>{n.text}</p>
            </div>
          ))}
        </section>
        {p.synthetic && <p className="note" style={{ textAlign: 'center' }}>Paciente fictício, para demonstração.</p>}
      </main>
    </div>
  );
}

