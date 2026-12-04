import { useScreen, useStore } from '../store.jsx';
import { Top } from '../components/ui.jsx';
import BodyPhotos from '../components/BodyPhotos.jsx';

const MONTHS = ['Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov'];
const SERIES = {
  peso: { label: 'Peso', name: 'Peso', unit: 'kg', data: [82.4, 80.9, 79.1, 77.8, 76.2, 75.0], sign: ' kg' },
  gordura: { label: 'Gordura %', name: 'Gordura corporal', unit: '%', data: [38.2, 37.0, 35.6, 34.4, 33.0, 31.7], sign: ' p.p.' },
  magra: { label: 'Massa magra', name: 'Massa magra', unit: 'kg', data: [50.9, 51.0, 50.9, 51.0, 51.1, 51.2], sign: ' kg' },
  cintura: { label: 'Cintura', name: 'Cintura', unit: 'cm', data: [98, 96, 94, 92, 90.5, 89], sign: ' cm' },
};
const BIO = [
  ['Gordura (massa)', '23,8 kg', '−7,7 kg desde jun'],
  ['Massa muscular', '28,4 kg', '+0,4 kg desde jun'],
  ['Água corporal', '50,1%', '+3,2 p.p.'],
  ['Gordura visceral', 'Nível 9', 'Era nível 13'],
  ['Taxa metabólica basal', '1.512 kcal', 'Estável'],
  ['IMC', '27,9', 'Era 30,6'],
];
const MEASURES = [['Cintura', '98', '89', '−9'], ['Quadril', '112', '106', '−6'], ['Braço', '34', '32', '−2'], ['Coxa', '62', '58', '−4']];
const HISTORY = [
  ['Bioimpedância + medidas', 'Avaliação mensal · clínica', '24/11'],
  ['Bioimpedância + medidas', 'Avaliação mensal · clínica', '27/10'],
  ['Pesagem domiciliar', 'Registrada por você no app', '12/10'],
  ['Bioimpedância + medidas', 'Avaliação mensal · clínica', '25/09'],
];

export function HealthTabs({ current }) {
  return (
    <nav aria-label="Áreas da saúde" className="seg scrollable">
      {[['#/saude', 'Corpo'], ['#/exames', 'Exames'], ['#/sono', 'Sono'], ['#/hidratacao', 'Hidratação'], ['#/exercicios', 'Exercícios']].map(([href, label]) => (
        <a key={href} href={href} className={current === href ? 'on' : ''} aria-current={current === href ? 'page' : undefined}>{label}</a>
      ))}
    </nav>
  );
}

function SemAvaliacao() {
  return (
    <div className="screen">
      <Top eyebrow="Pilar Body" title="Sua evolução"><HealthTabs current="#/saude" /></Top>
      <main className="scroll">
        <section aria-label="Avaliação corporal" className="card" style={{ alignItems: 'center', textAlign: 'center', gap: 8 }}>
          <p style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Sua primeira avaliação aparece aqui</p>
          <p className="note">Peso, gordura, massa magra e medidas entram quando a clínica lançar sua bioimpedância. A partir daí você acompanha a evolução mês a mês.</p>
        </section>
        <BodyPhotos />
      </main>
    </div>
  );
}

export default function Saude() {
  const { user } = useStore();
  if (!user.demo) return <SemAvaliacao />;
  return <SaudeDemo />;
}

function SaudeDemo() {
  const [s, set] = useScreen('saude');
  const key = s.metric || 'peso';
  const m = SERIES[key];
  const fmt = (v) => v.toFixed(1).replace('.', ',');
  const min = Math.min(...m.data), max = Math.max(...m.data);
  const pad = (max - min || 1) * 0.15;
  const lo = min - pad, hi = max + pad;
  const W = 318;
  const xs = m.data.map((_, i) => 16 + i * ((W - 32) / 5));
  const ys = m.data.map((v) => 124 - ((v - lo) / (hi - lo)) * 108);
  const pts = xs.map((x, i) => x.toFixed(1) + ',' + ys[i].toFixed(1)).join(' ');
  const diff = m.data[5] - m.data[0];

  return (
    <div className="screen">
      <Top eyebrow="Pilar Body" title="Sua evolução"><HealthTabs current="#/saude" /></Top>
      <main className="scroll">
        <section aria-label="Evolução" className="card" style={{ gap: 14 }}>
          <div role="tablist" aria-label="Indicador" className="chips">
            {Object.entries(SERIES).map(([k, v]) => (
              <button key={k} type="button" role="tab" aria-selected={k === key} className={'chip round' + (k === key ? ' on' : '')} style={{ minHeight: 36 }} onClick={() => set({ metric: k })}>{v.label}</button>
            ))}
          </div>
          <div className="between" style={{ alignItems: 'flex-end' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="muted" style={{ fontSize: 13 }}>{m.name} atual</span>
              <span style={{ fontSize: 34, fontWeight: 600, lineHeight: 1 }}>{fmt(m.data[5])}<span style={{ fontSize: 16, fontWeight: 500 }}> {m.unit}</span></span>
            </div>
            <span className="pill" style={{ fontSize: 13, padding: '6px 10px' }}>{diff > 0 ? '+' : '−'}{fmt(Math.abs(diff))}{m.sign} desde jun</span>
          </div>
          <svg role="img" aria-label={`${m.name} de junho a novembro: ${m.data.map(fmt).join(', ')} ${m.unit}`} width="100%" height="140" viewBox={`0 0 ${W} 140`} preserveAspectRatio="none" style={{ display: 'block' }}>
            {[16, 70].map((y) => <line key={y} x1="16" y1={y} x2={W - 16} y2={y} stroke="#E9E4D0" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
            <line x1="16" y1="124" x2={W - 16} y2="124" stroke="#E6E1CC" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <polyline points={pts} fill="none" stroke="#5B5638" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <circle cx={xs[5]} cy={ys[5]} r="5" fill="#5B5638" stroke="#fff" strokeWidth="2" />
          </svg>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 2, textAlign: 'center' }}>
            {m.data.map((v, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>{fmt(v)}</span>
                <span className="muted" style={{ fontSize: 11 }}>{MONTHS[i]}</span>
              </div>
            ))}
          </div>
        </section>

        <BodyPhotos />

        <section aria-label="Última bioimpedância" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="between" style={{ alignItems: 'baseline' }}>
            <h2 className="h2">Bioimpedância</h2>
            <span className="small muted">24/11/2026</span>
          </div>
          <div className="grid2">
            {BIO.map(([k, v, d]) => <div key={k} className="stat"><span className="k">{k}</span><span className="v">{v}</span><span className="d">{d}</span></div>)}
          </div>
        </section>

        <section aria-label="Medidas corporais" className="card list" style={{ padding: '6px 16px 10px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) repeat(3, minmax(0,1fr))', gap: 8, padding: '12px 0 8px', fontSize: 12, color: 'var(--olive)', fontWeight: 600 }}>
            <span>Medidas (cm)</span><span style={{ textAlign: 'right' }}>Jun</span><span style={{ textAlign: 'right' }}>Nov</span><span style={{ textAlign: 'right' }}>Dif.</span>
          </div>
          {MEASURES.map(([k, a, b, d]) => (
            <div key={k} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) repeat(3, minmax(0,1fr))', gap: 8, padding: '10px 0', borderTop: '1px solid var(--line-soft)', fontSize: 14 }}>
              <span>{k}</span><span className="muted" style={{ textAlign: 'right' }}>{a}</span><span style={{ textAlign: 'right', fontWeight: 600 }}>{b}</span><span style={{ textAlign: 'right', fontWeight: 600, color: 'var(--olive-dk)' }}>{d}</span>
            </div>
          ))}
        </section>

        <section aria-label="Histórico de avaliações" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h2 className="h2">Histórico de avaliações</h2>
          {HISTORY.map(([t, sub, d]) => (
            <div key={d} className="card between" style={{ flexDirection: 'row', padding: '12px 14px', borderRadius: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{t}</span>
                <span className="small muted">{sub}</span>
              </div>
              <span className="muted" style={{ fontSize: 13 }}>{d}</span>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
