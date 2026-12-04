import { useScreen, useStore } from '../store.jsx';
import { Bars, Ring, Switch, Top } from '../components/ui.jsx';
import { HealthTabs } from './Saude.jsx';

const VITALS = [
  ['Oxigenação (SpO₂) média', '96', '%', 'Mínima 93% · dentro do esperado'],
  ['FC de repouso', '62', 'bpm', '−4 bpm desde junho'],
  ['Variabilidade (VFC)', '38', 'ms', '+6 ms desde junho'],
  ['Respiração', '14,6', 'rpm', 'Estável'],
  ['Temperatura', '+0,2', '°C', 'vs. sua média'],
  ['Tempo para adormecer', '18', 'min', 'Meta: até 20 min'],
];
const hfmt = (v) => { const h = Math.floor(v), m = Math.round((v - h) * 60); return h + 'h' + (m < 10 ? '0' : '') + m; };
const SERIES = {
  horas: { label: 'Horas', data: [7.2, 6.4, 7.3, 7.1, 7.5, 7.0, 6.2], max: 9, goal: 7, fmt: hfmt, cap: 'Linha tracejada: meta de 7 h · 5 de 7 noites na meta' },
  score: { label: 'Pontuação', data: [82, 70, 84, 80, 86, 79, 74], max: 100, goal: 75, fmt: (v) => v, cap: 'Linha tracejada: referência de sono bom (75)' },
  spo2: { label: 'SpO₂', data: [96, 95, 97, 96, 96, 97, 96], max: 100, min: 85, goal: 90, fmt: (v) => v + '%', cap: 'Média da noite · linha tracejada: 90%, limite para alertar sua equipe' },
};
const WD = ['Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom', 'Seg'];
const PHASES = [['Profundo', '1h05', 16, '#3A3620'], ['REM', '1h20', 20, '#8C8560'], ['Leve', '3h45', 56, '#FFFFFF'], ['Acordada', '30 min', 8, '#E8A77A']];

export default function Sono() {
  const { user } = useStore();
  if (!user.demo) {
    return (
      <div className="screen">
        <Top eyebrow="Pilar Mind · anel e relógio" title="Sono e sinais"><HealthTabs current="#/sono" /></Top>
        <main className="scroll">
          <section aria-label="Sono" className="card" style={{ alignItems: 'center', textAlign: 'center', gap: 8 }}>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Nenhum anel ou relógio conectado</p>
            <p className="note">Horas e qualidade do sono, frequência cardíaca de repouso e oxigenação chegam do seu anel ou relógio. A conexão está em preparação.</p>
            <a href="#/dispositivos" className="btn ghost">Ver dispositivos</a>
          </section>
        </main>
      </div>
    );
  }
  return <SonoDemo />;
}

function SonoDemo() {
  const [s, set] = useScreen('sono');
  const key = s.metric || 'horas';
  const m = SERIES[key];
  const lo = m.min || 0;
  const scale = (v) => Math.round(((v - lo) / (m.max - lo)) * 105);
  const bars = m.data.map((v, i) => ({ label: WD[i], text: m.fmt(v), h: scale(v), color: i === 6 ? '#D9CC85' : v >= m.goal ? '#5B5638' : '#BDB79B' }));
  const alertOn = s.alert ?? true;

  return (
    <div className="screen">
      <Top eyebrow="Pilar Mind · anel e relógio" title="Sono e sinais"><HealthTabs current="#/sono" /></Top>
      <main className="scroll">
        <a href="#/dispositivos" className="row small muted" style={{ gap: 8, textDecoration: 'none', minHeight: 32 }}>
          <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 4, background: '#7C9A3A' }} />Oura Ring e Apple Watch · sincronizado às 07:42
        </a>

        <section aria-label="Qualidade do sono" className="hero" style={{ gap: 16 }}>
          <div className="row" style={{ gap: 18 }}>
            <div style={{ position: 'relative', width: 104, height: 104, flexShrink: 0 }}>
              <Ring pct={74} size={104} width={3} label="Pontuação do sono 74 de 100" />
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span className="serif" style={{ fontSize: 38, lineHeight: 1 }}>74</span>
                <span className="muted" style={{ fontSize: 11 }}>de 100</span>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="eyebrow">Última noite</span>
              <span className="serif" style={{ fontSize: 28, lineHeight: 1.05 }}>Sono bom, mas curto</span>
              <span style={{ fontSize: 13, color: 'var(--olive-dk)' }}>6h10 dormindo · meta 7h<br />23:40 → 06:20 · eficiência 92%</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div role="img" aria-label="Fases do sono: profundo 1h05, REM 1h20, leve 3h45, acordada 30 minutos" style={{ display: 'flex', height: 14, borderRadius: 7, overflow: 'hidden', background: '#fff' }}>
              {PHASES.map(([n, , w, c]) => <div key={n} style={{ width: w + '%', background: c }} />)}
            </div>
            <div className="grid2" style={{ gap: '6px 12px', fontSize: 13 }}>
              {PHASES.map(([n, t, , c]) => (
                <span key={n} className="row" style={{ gap: 6 }}><span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 3, background: c, border: c === '#FFFFFF' ? '1px solid #BDB79B' : 'none' }} />{n} · {t}</span>
              ))}
            </div>
          </div>
        </section>

        <section aria-label="Sinais da noite" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="h2">Sinais da noite</h2>
          <div className="grid2">
            {VITALS.map(([k, v, u, d]) => (
              <div key={k} className="stat"><span className="k">{k}</span><span className="v" style={{ fontSize: 22 }}>{v}<span style={{ fontSize: 13, fontWeight: 500 }}> {u}</span></span><span className="d">{d}</span></div>
            ))}
          </div>
          <p className="note">Oxigenação e temperatura do anel são estimativas de bem-estar, não exames. Sua equipe avalia as tendências com você.</p>
        </section>

        <section aria-label="Histórico de sono" className="card">
          <div role="tablist" aria-label="Indicador do histórico" className="seg" style={{ gridTemplateColumns: 'repeat(3, 1fr)', borderRadius: 12 }}>
            {Object.entries(SERIES).map(([k, v]) => <button key={k} type="button" role="tab" aria-selected={k === key} className={k === key ? 'on' : ''} style={{ minHeight: 36, fontSize: 13 }} onClick={() => set({ metric: k })}>{v.label}</button>)}
          </div>
          <Bars items={bars} goalPx={scale(m.goal)} />
          <p className="note">{m.cap}</p>
        </section>

        <section aria-label="Alertas para a equipe" className="card between" style={{ flexDirection: 'row', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>Avisar minha equipe</span>
            <span className="small muted" style={{ lineHeight: 1.4 }}>Se a oxigenação noturna ficar abaixo de 90% ou a FC de repouso subir por 3 noites seguidas</span>
          </div>
          <Switch on={alertOn} onChange={(v) => set({ alert: v })} label="Avisar minha equipe" />
        </section>
      </main>
    </div>
  );
}
