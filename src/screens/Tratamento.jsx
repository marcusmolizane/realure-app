import { useScreen, useDayMap } from '../store.jsx';
import { Icon, Ring, Top, useSoon } from '../components/ui.jsx';

const HOME = { tag: 'Em casa', cls: '' };
const CLINIC = { tag: 'Na clínica', cls: ' butter' };
const NEXT = [
  { day: 'Hoje', items: [
    { id: 'omega', time: '13:00', name: 'Ômega 3', how: '2 cápsulas · após o almoço', ...HOME, today: true },
    { id: 'vitd', time: '20:00', name: 'Vitamina D3', how: '1 cápsula · com o jantar', ...HOME, today: true },
  ] },
  { day: 'Próxima aplicação', items: [{ id: 'inj', time: '08:30', name: 'Aplicação semanal', how: 'Injetável · dose conforme prescrição', ...CLINIC }] },
  { day: 'Antes de dormir', items: [{ id: 'mag', time: '22:00', name: 'Magnésio', how: '1 cápsula · antes de dormir', ...HOME }] },
];
const DONE = [
  ['Vitamina D3', 'Tomada às 20:12', '29/11', true],
  ['Ômega 3', 'Esquecida · registrada pela paciente', '28/11', false],
  ['Aplicação semanal', 'Aplicada pela enfermagem', '25/11', true],
  ['Soroterapia', 'Protocolo da clínica · 45 min', '18/11', true],
  ['Aplicação semanal', 'Aplicada pela enfermagem', '18/11', true],
  ['Aplicação semanal', 'Aplicada pela enfermagem', '11/11', true],
];

const hm = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export default function Tratamento() {
  const [s, set] = useScreen('tratamento');
  const [meds, setMeds] = useDayMap('medsToday');
  const soon = useSoon();
  const tab = s.tab || 'next';
  const takenMap = meds.taken || {};
  const toggle = (id) => setMeds((m) => ({ taken: { ...(m.taken || {}), [id]: (m.taken || {})[id] ? false : new Date().toISOString() } }));

  // Doses de hoje já tomadas entram no topo do histórico
  const todayDone = NEXT[0].items.filter((m) => takenMap[m.id]).map((m) => [m.name, 'Tomada às ' + hm(takenMap[m.id]), 'Hoje', true]);
  const done = [...todayDone, ...DONE];
  const extra = todayDone.length;
  const pct = Math.round(((32 + extra) / (34 + extra)) * 100);

  return (
    <div className="screen">
      <Top eyebrow="Tratamento" title="Suas medicações">
        <div role="tablist" aria-label="Medicações" className="seg" style={{ gridTemplateColumns: '1fr 1fr' }}>
          {[['next', 'Próximas'], ['done', 'Realizadas']].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={k === tab} className={k === tab ? 'on' : ''} onClick={() => set({ tab: k })}>{l}</button>
          ))}
        </div>
      </Top>
      <main className="scroll">
        <section aria-label="Adesão ao tratamento" className="hero between" style={{ flexDirection: 'row', padding: '16px 18px', borderRadius: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span className="muted" style={{ fontSize: 13 }}>Adesão nos últimos 30 dias</span>
            <span style={{ fontSize: 30, fontWeight: 600, lineHeight: 1.1 }}>{pct}%</span>
            <span className="muted" style={{ fontSize: 13 }}>{32 + extra} de {34 + extra} doses no horário</span>
          </div>
          <Ring pct={pct} label={pct + '% de adesão'} />
        </section>

        {tab === 'next' ? NEXT.map((d) => (
          <section key={d.day} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h2 className="h2s" style={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}>{d.day}</h2>
            {d.items.map((m) => {
              const t = takenMap[m.id];
              return (
                <div key={m.id} className="card" style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16 }}>
                  <span style={{ width: 52, flexShrink: 0, textAlign: 'center', fontSize: 16, fontWeight: 600 }}>{m.time}</span>
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2, borderLeft: '1px solid var(--line-soft)', paddingLeft: 12 }}>
                    <span style={{ fontSize: 15, fontWeight: 600 }}>{m.name}</span>
                    <span className="muted" style={{ fontSize: 13 }}>{t ? 'Tomada às ' + hm(t) : m.how}</span>
                  </div>
                  {m.today ? (
                    <button type="button" className="btn sm" aria-pressed={!!t} onClick={() => toggle(m.id)} style={t ? { background: 'var(--beige)', color: 'var(--olive-dk)' } : undefined}>
                      {t ? <><Icon.check />Tomada</> : 'Tomei'}
                    </button>
                  ) : (
                    <span className={'pill' + m.cls} style={{ padding: '4px 8px' }}>{m.tag}</span>
                  )}
                </div>
              );
            })}
          </section>
        )) : (
          <section className="card list">
            {done.map(([name, note, date, ok], i) => (
              <div key={i} className="row sep-row">
                <div style={{ width: 32, height: 32, flexShrink: 0, borderRadius: 16, background: ok ? 'var(--beige)' : 'var(--peach)', color: ok ? 'var(--olive-dk)' : 'var(--peach-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {ok ? <Icon.check width={2.4} /> : <Icon.alert />}
                </div>
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 15, fontWeight: 500 }}>{name}</span>
                  <span className="small muted">{note}</span>
                </div>
                <span className="muted" style={{ fontSize: 13 }}>{date}</span>
              </div>
            ))}
          </section>
        )}

        <section aria-label="Prescrição atual" className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <div className="icon-box" style={{ background: 'var(--butter)', color: 'var(--ink)' }}><Icon.doc /></div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>Prescrição atual</span>
            <span className="muted" style={{ fontSize: 13 }}>Dr. Frederico Chaves · 03/11/2026</span>
          </div>
          <button type="button" className="btn ghost sm" onClick={soon('Prescrição')}>Abrir</button>
        </section>
      </main>
    </div>
  );
}
