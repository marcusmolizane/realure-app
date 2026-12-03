import { useScreen } from '../store.jsx';
import { Flower, PILLAR_FOCUS, TopBack, useSoon } from '../components/ui.jsx';

const TAGS = {
  Body: { bg: '#F3E6A6', fg: '#161512', bar: '#5B5638' },
  Mind: { bg: '#EFEBD3', fg: '#3A3620', bar: '#5B5638' },
  Social: { bg: '#FCE5CD', fg: '#7A3E0E', bar: '#A8673A' },
  Fitness: { bg: '#E9E4D0', fg: '#3A3620', bar: '#3A3620' },
};
const GOALS = [
  { pillar: 'Body', title: 'Chegar a 68 kg com saúde', pct: 51, detail: 'De 82,4 kg (jun) para 75,0 kg hoje · faltam 7 kg' },
  { pillar: 'Body', title: 'Reduzir gordura corporal para 28%', pct: 64, detail: 'De 38,2% para 31,7% · preservando massa magra' },
  { pillar: 'Body', title: 'Glicemia de jejum abaixo de 100', pct: 100, detail: 'Concluído · 94 mg/dL no exame de 10/11' },
  { pillar: 'Mind', title: 'Dormir 7 horas por noite', pct: 71, detail: '5 de 7 noites nesta semana' },
  { pillar: 'Mind', title: 'Manter a terapia quinzenal', pct: 67, detail: '8 de 12 sessões do plano realizadas' },
  { pillar: 'Fitness', title: 'Treinar 3 vezes por semana', pct: 67, detail: '2 de 3 treinos nesta semana' },
  { pillar: 'Social', title: 'Caminhada em grupo aos sábados', pct: 50, detail: '2 de 4 sábados em novembro' },
];

export default function Objetivos() {
  const [s, set] = useScreen('objetivos');
  const soon = useSoon();
  const active = s.filter || 'Todos';
  const goals = GOALS.filter((g) => active === 'Todos' || g.pillar === active);

  return (
    <div className="screen">
      <TopBack eyebrow="Wellness" title="Seus objetivos" />
      <main className="scroll">
        <section aria-label="Meu porquê" className="hero" style={{ gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--olive)' }}>Meu porquê</span>
          <p className="serif" style={{ margin: 0, fontSize: 26, fontStyle: 'italic', lineHeight: 1.2 }}>“Quero ter energia para viver meus dias, não só passar por eles.”</p>
          <p className="note">Definido com sua equipe em 15/06/2026</p>
        </section>

        <div role="tablist" aria-label="Filtrar por pilar" className="chips" style={{ gap: 8 }}>
          {['Todos', 'Body', 'Mind', 'Fitness', 'Social'].map((l) => (
            <button key={l} type="button" role="tab" aria-selected={l === active} className={'chip round' + (l === active ? ' on' : '')} style={{ padding: '0 16px' }} onClick={() => set({ filter: l })}>{l}</button>
          ))}
        </div>

        {goals.map((g) => {
          const t = TAGS[g.pillar];
          return (
            <article key={g.title} className="card" style={{ gap: 10 }}>
              <div className="between">
                <div className="row" style={{ gap: 8 }}>
                  <Flower size={24} focus={PILLAR_FOCUS[g.pillar]} />
                  <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', padding: '4px 10px', borderRadius: 999, background: t.bg, color: t.fg }}>Pilar {g.pillar}</span>
                </div>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{g.pct}%</span>
              </div>
              <h2 className="h2">{g.title}</h2>
              <div className="bar"><div style={{ width: g.pct + '%', background: t.bar }} /></div>
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>{g.detail}</p>
            </article>
          );
        })}

        <button type="button" onClick={soon('Propor objetivo')} className="btn lg" style={{ background: 'transparent', border: '1.5px dashed #BDB79B' }}>Propor novo objetivo à equipe</button>
      </main>
    </div>
  );
}
