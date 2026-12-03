import { useStore } from '../store.jsx';
import { Ring, TopBack } from '../components/ui.jsx';
import { patientScore, scoreHistory } from '../patient.js';
import { fmtDateShort } from '../clinical.js';

const TIPS = {
  corpo: 'Siga o plano alimentar e os treinos de força: reduzir gordura mantendo massa magra é o que mais move este pilar.',
  exames: 'Converse com sua equipe sobre os indicadores fora da faixa e refaça os exames na data combinada.',
  sono: 'Mire em 7 horas ou mais por noite. Desligar as telas 1 hora antes ajuda.',
  movimento: 'Some 150 minutos de atividade por semana e 3 treinos. Caminhadas contam.',
  hidratacao: 'Registre a água ao longo do dia e tente bater a meta todos os dias.',
  mente: 'Registre como você está todos os dias no Início. Isso ajuda sua psicóloga a acompanhar.',
  adesao: 'Marque “Tomei” na hora de cada dose. Ative os lembretes.',
};

export function ScoreTrend({ points, height = 120 }) {
  if (points.length < 2) return <p className="note">O gráfico aparece a partir do segundo mês de registros.</p>;
  const W = 318, H = height, P = 18;
  const lo = Math.max(0, Math.min(...points.map((p) => p.score)) - 10), hi = Math.min(100, Math.max(...points.map((p) => p.score)) + 8);
  const x = (i) => P + (i * (W - 2 * P)) / (points.length - 1);
  const y = (v) => H - 20 - ((v - lo) / (hi - lo || 1)) * (H - 40);
  return (
    <svg role="img" aria-label={'Evolução do Health Score: ' + points.map((p) => `${p.score} em ${fmtDateShort(p.date)}`).join(', ')} width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ display: 'block' }}>
      <polyline points={points.map((p, i) => `${x(i)},${y(p.score)}`).join(' ')} fill="none" stroke="#5B5638" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      {points.map((p, i) => (
        <g key={p.date}>
          <circle cx={x(i)} cy={y(p.score)} r="4.5" fill="#3A3620" stroke="#fff" strokeWidth="2" />
          <text x={x(i)} y={y(p.score) - 9} textAnchor="middle" fontSize="11" fontWeight="600" fill="#161512">{p.score}</text>
          <text x={x(i)} y={H - 4} textAnchor="middle" fontSize="10" fill="#5B5638">{['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][+p.date.slice(5, 7) - 1]}</text>
        </g>
      ))}
    </svg>
  );
}

export function PillarList({ hs, links = true }) {
  return (
    <div className="list">
      {hs.parts.map((p) => {
        const inner = (
          <>
            <div className="between" style={{ alignItems: 'baseline', width: '100%' }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{p.label} <span className="small muted" style={{ fontWeight: 500 }}>· peso {p.weight}</span></span>
              <span style={{ fontSize: 16, fontWeight: 600 }}>{p.available ? p.score : '—'}</span>
            </div>
            <div className="bar" aria-hidden="true" style={{ height: 6, width: '100%' }}><div style={{ width: (p.score || 0) + '%', background: p.available && p.score < 55 ? '#B8740F' : undefined }} /></div>
            <span className="small muted">{p.detail}</span>
          </>
        );
        const st = { display: 'flex', flexDirection: 'column', gap: 6, padding: '12px 0', borderTop: '1px solid var(--line-soft)', textDecoration: 'none', color: 'inherit' };
        return links ? <a key={p.id} href={p.href} style={st}>{inner}</a> : <div key={p.id} style={st}>{inner}</div>;
      })}
    </div>
  );
}

export default function Score() {
  const { user, data } = useStore();
  const hs = patientScore(user, data);
  const hist = scoreHistory(user, data);
  const first = hist[0];
  const plural = (n) => (Math.abs(n) === 1 ? 'ponto' : 'pontos');
  const focus = hs.parts.filter((p) => p.available).sort((a, b) => (100 - b.score) * b.weight - (100 - a.score) * a.weight).slice(0, 2);

  return (
    <div className="screen">
      <TopBack eyebrow="Realure Health Score" title="Seu score" />
      <main className="scroll" style={{ paddingTop: 8 }}>
        <section aria-label="Health Score" className="hero" style={{ alignItems: 'center', gap: 10 }}>
          <div style={{ position: 'relative', width: 168, height: 168 }}>
            <Ring pct={hs.score || 0} size={168} width={2.6} label={`Health Score ${hs.score ?? 'indisponível'} de 100`} />
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span className="serif" style={{ fontSize: 60, lineHeight: 1 }}>{hs.score ?? '—'}</span>
              <span className="muted" style={{ fontSize: 13 }}>de 100</span>
            </div>
          </div>
          {hs.band && <span className="pill white" style={{ fontSize: 14, padding: '6px 12px', color: hs.band.color, fontWeight: 600 }}>{hs.band.label}</span>}
          <p className="muted" style={{ margin: 0, fontSize: 13, textAlign: 'center' }}>
            Baseado em {hs.coverage}% dos dados possíveis{first && hist.length > 1 && hs.score != null ? ` · ${hs.score - first.score >= 0 ? '+' : ''}${hs.score - first.score} ${plural(hs.score - first.score)} desde ${new Date(first.date + 'T12:00').toLocaleDateString('pt-BR', { month: 'long' })}` : ''}
          </p>
        </section>

        <section aria-label="Evolução" className="card">
          <h2 className="h2">Evolução</h2>
          <ScoreTrend points={hist} />
        </section>

        {focus.length > 0 && (
          <section aria-label="Onde focar" className="card" style={{ background: 'var(--butter)', borderColor: 'var(--butter-bd)' }}>
            <h2 className="h2">Onde focar agora</h2>
            {focus.map((p) => <p key={p.id} style={{ margin: 0, fontSize: 14, lineHeight: 1.45 }}><strong>{p.label}:</strong> {TIPS[p.id]}</p>)}
          </section>
        )}

        <section aria-label="Pilares" className="card" style={{ paddingBottom: 6 }}>
          <h2 className="h2">Os 7 pilares</h2>
          <PillarList hs={hs} />
        </section>

        <section aria-label="Como é calculado" className="card">
          <h2 className="h2s">Como o score é calculado</h2>
          <p className="note" style={{ color: 'var(--olive-dk)' }}>
            Cada pilar recebe uma nota de 0 a 100 a partir dos seus dados: composição corporal e cintura, exames dentro da faixa de referência,
            horas e qualidade do sono, minutos de atividade e treinos na semana (meta da OMS: 150 min), água em relação à sua meta, humor registrado
            e doses tomadas no horário. O score é a média ponderada dos pilares. Pilares sem dados ficam de fora e o peso deles é redistribuído;
            por isso mostramos a cobertura. O score é um indicador de acompanhamento, não um diagnóstico.
          </p>
        </section>
      </main>
    </div>
  );
}
