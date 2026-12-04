import { useEffect } from 'react';
import { useStore, useDayMap, useScreen, firstName, todayKey } from '../store.jsx';
import { Avatar, Flower, Icon, Ring } from '../components/ui.jsx';
import { patientScore } from '../patient.js';
import { labSeries, latestLabs, labStatus, ANALYTE, fmtDateShort } from '../clinical.js';
import { WATER_GOAL, fmtL, todayLong, TODAY_MED, upcomingAppointments, apptDM } from '../data.js';

import { MOODS } from '../clinical.js';

export default function Inicio() {
  const { user, data, setScreen } = useStore();
  const [meds, setMeds] = useDayMap('medsToday');
  const [mood, setMood] = useDayMap('mood');
  const [water] = useDayMap('water');
  const [labs] = useScreen('labs');
  const hs = patientScore(user, data);
  const latest = latestLabs(labSeries(labs, { demo: !!user.demo }));
  const offRange = latest.filter((r) => labStatus(r.analyte, r.value) !== 'ok');
  const lastLab = latest.reduce((m, r) => (r.date > m ? r.date : m), '');
  const focus = hs.parts.filter((p) => p.available).sort((a, b) => (100 - b.score) * b.weight - (100 - a.score) * a.weight)[0];

  // guarda o score do dia para o histórico de evolução
  useEffect(() => {
    if (hs.score == null) return;
    const k = todayKey();
    if (data.scoreLog?.[k] !== hs.score) setScreen('scoreLog', { [k]: hs.score });
  }, [hs.score]); // eslint-disable-line
  const [agenda] = useScreen('agenda');
  const [ex] = useScreen('exercicios');

  const taken = !!(meds.taken || {})[TODAY_MED.id];
  const waterMl = (water.log || []).reduce((a, l) => a + l.ml, 0);
  const waterPct = Math.min(100, Math.round((waterMl / WATER_GOAL) * 100));
  const workouts = (user.demo ? 3 : 0) + (ex.added || []).filter((h) => user.demo || (h.at && h.at.slice(0, 7) === todayKey().slice(0, 7))).length;
  const next = upcomingAppointments(agenda.booked)[0];

  return (
    <div className="screen">
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'calc(28px + var(--safe-top)) 20px 12px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div className="row" style={{ gap: 6, marginBottom: 6 }}>
            <Flower size={20} stroke={1.3} />
            <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em' }}>realure</span>
          </div>
          <h1 className="h1">Olá, {firstName(user.name)}</h1>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>{todayLong()}</p>
        </div>
        <a href="#/perfil" aria-label="Abrir perfil" style={{ textDecoration: 'none', color: 'var(--ink)' }}><Avatar user={user} size={48} fontSize={17} /></a>
      </header>

      <main className="scroll tight">
        <a href="#/score" aria-label={`Health Score ${hs.score ?? 'sem dados'}. Ver detalhes`} className="hero" style={{ flexDirection: 'row', alignItems: 'center', gap: 16, textDecoration: 'none', color: 'inherit' }}>
          <div style={{ position: 'relative', width: 96, height: 96, flexShrink: 0 }}>
            <Ring pct={hs.score || 0} size={96} width={2.4} label="" />
            <span className="serif" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38 }}>{hs.score ?? '—'}</span>
          </div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--olive)' }}>Health Score</span>
            <span className="serif" style={{ fontSize: 26, lineHeight: 1.05 }}>{hs.band ? hs.band.label : 'Registre seus dados'}</span>
            <span className="muted" style={{ fontSize: 13, lineHeight: 1.35 }}>{focus ? `Foco: ${focus.label.toLowerCase()} · ${focus.score}/100` : 'Água, humor e exames já contam.'}</span>
          </div>
          <Icon.chevron />
        </a>

        <section aria-label="Próxima consulta" className="card" style={{ background: '#fff' }}>
          <div className="between">
            <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--olive)' }}>Próxima consulta</span>
            {next && <span className="pill" style={{ fontWeight: 500 }}>{next.mode}</span>}
          </div>
          {next ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <p className="serif" style={{ margin: 0, fontSize: 30, lineHeight: 1.1 }}>{next.title}</p>
              <p className="muted" style={{ margin: 0, fontSize: 14 }}>{next.who} · {apptDM(next)} às {next.time}</p>
            </div>
          ) : (
            <p className="serif" style={{ margin: 0, fontSize: 28, lineHeight: 1.1 }}>Nenhuma consulta marcada</p>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <a href="#/agenda" className="btn flex1">Ver agenda</a>
            <a href="#/agenda" className="btn ghost flex1">{next ? 'Reagendar' : 'Agendar'}</a>
          </div>
        </section>

        <section aria-label="Medicação de hoje" className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: '14px 16px' }}>
          <div className="icon-box"><Icon.pill size={22} /></div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <p className="muted" style={{ margin: 0, fontSize: 12 }}>Hoje · {TODAY_MED.time}</p>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{TODAY_MED.name} · {TODAY_MED.how}</p>
          </div>
          {taken ? (
            <button type="button" className="btn" style={{ background: 'var(--beige)', color: 'var(--olive-dk)', fontSize: 13, padding: '0 12px' }}
              onClick={() => setMeds((m) => ({ taken: { ...(m.taken || {}), [TODAY_MED.id]: false } }))} aria-label="Tomada. Toque para desfazer">
              <Icon.check />Tomada
            </button>
          ) : (
            <button type="button" className="btn" onClick={() => setMeds((m) => ({ taken: { ...(m.taken || {}), [TODAY_MED.id]: new Date().toISOString() } }))}>Tomei</button>
          )}
        </section>

        <section aria-label="Seu dia" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="h2">Seu dia</h2>
          <div className="grid3">
            <a href="#/hidratacao" className="stat" style={{ textDecoration: 'none', minHeight: 104 }}>
              <span className="k">Água</span><span className="v">{fmtL(waterMl)} L</span><span className="k">de 2,6 L</span>
              <span aria-hidden="true" className="bar" style={{ height: 4, marginTop: 'auto' }}><div style={{ width: waterPct + '%' }} /></span>
            </a>
            <a href="#/sono" className="stat" style={{ textDecoration: 'none', minHeight: 104 }}>
              <span className="k">Sono</span><span className="v">6h10</span><span className="k">Pontuação 74</span>
            </a>
            <a href="#/exercicios" className="stat" style={{ textDecoration: 'none', minHeight: 104 }}>
              <span className="k">Movimento</span><span className="v">6.240</span><span className="k">passos · {workouts} treinos</span>
            </a>
          </div>
        </section>

        <section aria-label="Como você está hoje" className="card">
          <div className="between" style={{ alignItems: 'baseline' }}>
            <h2 className="h2">Como você está hoje?</h2>
            <span className="eyebrow">Mind</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6 }}>
            {MOODS.map((m) => (
              <button key={m} type="button" aria-pressed={mood.value === m} className={'chip' + (mood.value === m ? ' on' : '')}
                style={{ padding: 0, fontSize: 12, minHeight: 44 }} onClick={() => setMood({ value: m })}>{m}</button>
            ))}
          </div>
          {mood.value && <p style={{ margin: 0, fontSize: 13, color: 'var(--olive-dk)' }}>Registrado. Sua psicóloga acompanha esse histórico com você.</p>}
        </section>

        <section aria-label="Seu corpo" className="card" style={{ gap: 14 }}>
          <div className="between">
            <h2 className="h2">Seu corpo</h2>
            <a href="#/saude" style={{ fontSize: 13, fontWeight: 600, textDecoration: 'none', minHeight: 32, display: 'flex', alignItems: 'center' }}>Ver histórico</a>
          </div>
          <div className="grid3">
            {[['Peso', '75,0', ' kg', '−7,4 kg'], ['Gordura', '31,7', ' %', '−6,5 p.p.'], ['Massa magra', '51,2', ' kg', '+0,3 kg']].map(([k, v, u, d]) => (
              <div key={k} style={{ background: 'var(--cream)', borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span className="small muted">{k}</span>
                <span style={{ fontSize: 22, fontWeight: 600 }}>{v}<span style={{ fontSize: 13, fontWeight: 500 }}>{u}</span></span>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--olive-dk)' }}>{d}</span>
              </div>
            ))}
          </div>
          <p className="note">Bioimpedância de 24/11 · comparado a junho/2026</p>
        </section>

        <a href="#/video" className="card" style={{ flexDirection: 'row', alignItems: 'center', padding: 12, textDecoration: 'none' }}>
          <span aria-hidden="true" style={{ width: 84, height: 64, flexShrink: 0, borderRadius: 12, background: 'var(--butter)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ width: 34, height: 34, borderRadius: 17, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon.play /></span>
          </span>
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', color: 'var(--olive)' }}>VÍDEO DA SEMANA · MIND</span>
            <span style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3 }}>Sono, hormônios e fome</span>
            <span className="small muted">8 min · Dr. Frederico Chaves</span>
          </span>
        </a>

        <a href="#/objetivos" className="card" style={{ gap: 10, textDecoration: 'none' }}>
          <div className="between" style={{ alignItems: 'baseline' }}>
            <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Objetivo principal</span>
            <span style={{ fontSize: 13, fontWeight: 600 }}>51%</span>
          </div>
          <span className="serif" style={{ fontSize: 26, lineHeight: 1.1 }}>Chegar a 68 kg com saúde</span>
          <div className="bar" style={{ background: 'rgba(22,21,18,0.14)' }}><div style={{ width: '51%' }} /></div>
          <span className="muted" style={{ fontSize: 13 }}>Faltam 7 kg · 5 objetivos ativos</span>
        </a>

        <div className="grid2">
          <a href="#/exames" style={{ background: 'var(--peach)', borderRadius: 18, padding: 14, display: 'flex', flexDirection: 'column', gap: 6, textDecoration: 'none', minHeight: 96 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--peach-ink)' }}>Exames{lastLab ? ' · ' + fmtDateShort(lastLab) : ''}</span>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{offRange.length ? `${offRange.length} fora da referência: ${offRange.slice(0, 2).map((r) => ANALYTE[r.analyte].name.split(' (')[0]).join(', ')}` : 'Todos na faixa de referência'}</span>
          </a>
          <a href="#/plano" style={{ background: 'var(--butter)', borderRadius: 18, padding: 14, display: 'flex', flexDirection: 'column', gap: 6, textDecoration: 'none', minHeight: 96 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Plano Semestral</span>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Termina em 15/12 · renovar</span>
          </a>
        </div>
        <p className="serif" style={{ margin: '10px 0 0', textAlign: 'center', fontStyle: 'italic', fontSize: 22, color: 'var(--olive-dk)' }}>to live a light Life.</p>
      </main>
    </div>
  );
}
