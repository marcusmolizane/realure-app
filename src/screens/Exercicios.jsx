import { useScreen, useStore, daysAgoKey } from '../store.jsx';
import { Bars, Icon, Top } from '../components/ui.jsx';
import { HealthTabs } from './Saude.jsx';

const BASE = [
  { type: 'Musculação', name: 'Musculação · Treino A', date: 'Seg, 30/11', stats: '52 min · 286 kcal · FC média 118 bpm', src: 'Apple Watch' },
  { type: 'Caminhada', name: 'Caminhada em grupo', date: 'Sáb, 28/11', stats: '48 min · 5,1 km · 212 kcal', src: 'Apple Watch · Comunidade Realure' },
  { type: 'Pilates', name: 'Pilates', date: 'Qua, 25/11', stats: '50 min · 180 kcal', src: 'Registro manual' },
  { type: 'Musculação', name: 'Musculação · Treino B', date: 'Seg, 23/11', stats: '55 min · 301 kcal · FC média 121 bpm', src: 'Apple Watch' },
  { type: 'Yoga', name: 'Yoga', date: 'Qui, 19/11', stats: '45 min · 120 kcal', src: 'Registro manual' },
  { type: 'Corrida', name: 'Corrida leve', date: 'Ter, 17/11', stats: '25 min · 3,2 km · 230 kcal', src: 'Apple Watch' },
];
const TYPES = ['Musculação', 'Caminhada', 'Pilates', 'Yoga', 'Corrida', 'Funcional'];
const EXERCISES = [['Agachamento livre', '3 × 12'], ['Leg press', '3 × 12'], ['Elevação pélvica', '3 × 15'], ['Panturrilha em pé', '3 × 20'], ['Prancha', '3 × 30 s']];
const DAYS = [['T', '24', false], ['Q', '25', true], ['Q', '26', false], ['S', '27', false], ['S', '28', true], ['D', '29', false], ['S', '30', true]];

const dateLabel = () => {
  const d = new Date();
  const wd = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  return wd.charAt(0).toUpperCase() + wd.slice(1) + ', ' + d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};

export default function Exercicios() {
  const { user } = useStore();
  const [s, set] = useScreen('exercicios');
  const added = s.added || [];
  const done = s.ex || {};
  const filter = s.filter || 'Todos';
  const fType = s.fType || 'Caminhada';
  const fDur = s.fDur || 30;
  const history = [...added, ...(user.demo ? BASE : [])].filter((h) => filter === 'Todos' || h.type === filter);
  const extraMin = added.reduce((a, h) => a + (h.min || 0), 0);
  const recent = added.filter((h) => h.at && h.at.slice(0, 10) >= daysAgoKey(6));
  const recentMin = recent.reduce((a, h) => a + (h.min || 0), 0);
  const week = user.demo ? DAYS : Array.from({ length: 7 }, (_, i) => {
    const k = daysAgoKey(6 - i), d = new Date(k + 'T12:00');
    return ['DSTQQSS'[d.getDay()], k.slice(8), recent.some((h) => h.at.slice(0, 10) === k)];
  });
  const doneCount = EXERCISES.filter((_, i) => done[i]).length;
  const months = [150, 120, 165, 180].map((v, i) => ({ label: 'Sem ' + (i + 1), text: v, h: Math.round((v / 200) * 105), color: v >= 150 ? '#5B5638' : '#BDB79B' }));

  const save = () => {
    const n = { type: fType, name: fType, date: dateLabel(), stats: fDur + ' min', src: 'Registro manual', min: fDur, at: new Date().toISOString() };
    set({ added: [n, ...added], form: false, filter: 'Todos' });
  };

  return (
    <div className="screen">
      <Top eyebrow="Pilar Fitness" title="Exercícios"><HealthTabs current="#/exercicios" /></Top>
      <main className="scroll" style={{ paddingTop: 8 }}>
        <section aria-label="Últimos 7 dias" className="hero" style={{ padding: 18 }}>
          <div className="between" style={{ alignItems: 'baseline' }}>
            <span className="eyebrow">Últimos 7 dias</span>
            <span className="small muted">Meta: 3 treinos · 150 min</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
            {week.map(([d, n, trained], i) => {
              const on = trained || (user.demo && i === 6 && added.length > 0);
              return (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span className="muted" style={{ fontSize: 11 }}>{d}</span>
                  <span aria-label={n + ': ' + (on ? 'treinou' : 'sem treino')} style={{ width: 34, height: 34, borderRadius: 17, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, background: on ? '#5B5638' : 'rgba(255,255,255,0.7)', color: on ? '#fff' : '#5B5638' }}>{n}</span>
                </div>
              );
            })}
          </div>
          <div className="grid3">
            {(user.demo ? [['Treinos', `${3 + added.length} de 3`], ['Minutos', 150 + extraMin], ['Passos hoje', '6.240']] : [['Treinos', `${recent.length} de 3`], ['Minutos', recentMin], ['Passos hoje', '—']]).map(([k, v]) => (
              <div key={k} style={{ background: 'rgba(255,255,255,0.7)', borderRadius: 14, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span className="small muted">{k}</span><span style={{ fontSize: 20, fontWeight: 600 }}>{v}</span>
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Próximo treino" className="card" style={{ gap: 10 }}>
          <div className="between" style={{ alignItems: 'baseline' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="small muted">{user.demo ? 'Prescrito pelo seu educador físico' : 'Sugestão de treino · seu educador físico pode ajustar'}</span>
              <h2 className="serif" style={{ margin: 0, fontSize: 26 }}>Treino B · Inferiores</h2>
            </div>
            <span style={{ fontSize: 13, fontWeight: 600 }}>{doneCount}/5</span>
          </div>
          {EXERCISES.map(([name, reps], i) => {
            const on = !!done[i];
            return (
              <button key={i} type="button" role="checkbox" aria-checked={on} onClick={() => set({ ex: { ...done, [i]: !on } })}
                className="row" style={{ minHeight: 48, padding: '0 12px', borderRadius: 12, border: '1px solid ' + (on ? 'var(--butter-bd)' : 'var(--line)'), background: on ? 'var(--cream)' : '#fff', textAlign: 'left' }}>
                <span style={{ width: 22, height: 22, flexShrink: 0, borderRadius: 6, border: '1.5px solid #5B5638', background: on ? '#5B5638' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}><Icon.check size={14} width={3} /></span>
                <span style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{name}</span>
                <span className="muted" style={{ fontSize: 13 }}>{reps}</span>
              </button>
            );
          })}
          {doneCount === 5 && <p style={{ margin: 0, fontSize: 13, color: 'var(--olive-dk)', fontWeight: 600 }}>Treino concluído. Muito bem!</p>}
        </section>

        <section aria-label="Histórico de treinos" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="between">
            <h2 className="h2">Histórico</h2>
            <button type="button" className="btn sm" onClick={() => set({ form: !s.form })}>{s.form ? 'Cancelar' : 'Registrar treino'}</button>
          </div>
          {s.form && (
            <div className="card" style={{ borderColor: 'var(--butter-bd)', borderRadius: 18, padding: 14, gap: 10 }}>
              <span className="h2s">Tipo de exercício</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {TYPES.map((t) => <button key={t} type="button" aria-pressed={t === fType} className={'chip round' + (t === fType ? ' on' : '')} style={{ minHeight: 36, fontWeight: 500 }} onClick={() => set({ fType: t })}>{t}</button>)}
              </div>
              <span className="h2s">Duração</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
                {[20, 30, 45, 60].map((d) => <button key={d} type="button" aria-pressed={d === fDur} className={'chip' + (d === fDur ? ' on' : '')} style={{ minHeight: 36, padding: 0, fontWeight: 500 }} onClick={() => set({ fDur: d })}>{d} min</button>)}
              </div>
              <button type="button" className="btn" style={{ minHeight: 46 }} onClick={save}>Salvar treino</button>
            </div>
          )}
          <div role="tablist" aria-label="Filtrar por tipo" className="chips">
            {['Todos', ...TYPES].map((t) => <button key={t} type="button" role="tab" aria-selected={t === filter} className={'chip round' + (t === filter ? ' on' : '')} style={{ minHeight: 36 }} onClick={() => set({ filter: t })}>{t}</button>)}
          </div>
          {history.length === 0 && <p className="note">Nenhum treino deste tipo.</p>}
          {history.map((h, i) => (
            <div key={i} className="card" style={{ padding: '12px 14px', borderRadius: 16, gap: 4 }}>
              <div className="between"><span style={{ fontSize: 15, fontWeight: 600 }}>{h.name}</span><span className="muted" style={{ fontSize: 13 }}>{h.date}</span></div>
              <span style={{ fontSize: 13, color: 'var(--olive-dk)' }}>{h.stats}</span>
              <span className="small muted">{h.src}</span>
            </div>
          ))}
        </section>

        {user.demo && <section aria-label="Minutos por semana" className="card">
          <h2 className="h2">Minutos ativos em novembro</h2>
          <Bars items={months} goalPx={Math.round((150 / 200) * 105)} maxBar={40} />
          <p className="note">Linha tracejada: meta de 150 min por semana</p>
        </section>}
      </main>
    </div>
  );
}
