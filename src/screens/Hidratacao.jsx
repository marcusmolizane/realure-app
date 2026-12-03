import { useScreen, useDaily } from '../store.jsx';
import { Bars, Ring, Switch, TopBack } from '../components/ui.jsx';
import { WATER_GOAL, fmtL, nowHM } from '../data.js';

const PAST = [['Ter', 2700], ['Qua', 2400], ['Qui', 2650], ['Sex', 2900], ['Sáb', 2600], ['Dom', 2750]];

export default function Hidratacao() {
  const [water, setWater] = useDaily('water');
  const [s, set] = useScreen('hidratacao');
  const log = water.log || [];
  const total = log.reduce((a, l) => a + l.ml, 0);
  const pct = Math.min(100, Math.round((total / WATER_GOAL) * 100));
  const add = (label, ml) => setWater((w) => ({ log: [...(w.log || []), { t: nowHM(), label, ml }] }));
  const undo = () => setWater((w) => ({ log: (w.log || []).slice(0, -1) }));

  const remOn = s.rem ?? true;
  const every = s.every || 2;
  const nextAt = (() => {
    const h = new Date().getHours();
    let n = 8; while (n <= h) n += every;
    return n > 20 ? 'amanhã às 08:00' : 'às ' + String(n).padStart(2, '0') + ':00';
  })();

  const week = [...PAST, ['Hoje', total]].map(([d, v]) => ({
    label: d, text: fmtL(v, 1), h: Math.round((Math.min(v, 3200) / 3200) * 120),
    color: d === 'Hoje' ? '#D9CC85' : v >= WATER_GOAL ? '#5B5638' : '#BDB79B',
  }));

  return (
    <div className="screen">
      <TopBack eyebrow="Pilar Body" title="Hidratação" />
      <main className="scroll" style={{ paddingTop: 8 }}>
        <section aria-label="Hidratação de hoje" className="hero" style={{ alignItems: 'center', gap: 16 }}>
          <div style={{ position: 'relative', width: 168, height: 168 }}>
            <Ring pct={pct} size={168} width={2.6} label={`Hidratação de hoje: ${fmtL(total)} de 2,6 litros`} />
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
              <span className="serif" style={{ fontSize: 44, lineHeight: 1 }}>{fmtL(total)} L</span>
              <span className="muted" style={{ fontSize: 13 }}>de 2,6 L · {pct}%</span>
            </div>
          </div>
          <div className="grid3" style={{ width: '100%' }}>
            {[['+ Copo', '200 ml', () => add('Copo de água', 200)], ['+ Garrafa', '500 ml', () => add('Garrafa', 500)]].map(([l, sub, fn]) => (
              <button key={l} type="button" className="btn white" onClick={fn} style={{ minHeight: 56, borderRadius: 14, flexDirection: 'column', gap: 2, fontSize: 13 }}>
                {l}<span className="muted" style={{ fontSize: 12, fontWeight: 500 }}>{sub}</span>
              </button>
            ))}
            <button type="button" className="btn soft-ghost" onClick={undo} disabled={!log.length} style={{ minHeight: 56, borderRadius: 14, fontSize: 13, background: 'transparent' }}>Desfazer</button>
          </div>
          <p className="note" style={{ textAlign: 'center' }}>Meta de 2,6 L definida pela sua nutricionista (35 ml por kg)</p>
        </section>

        <section aria-label="Lembretes" className="card">
          <div className="between" style={{ gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>Lembrete para beber água</span>
              <span className="muted" style={{ fontSize: 13 }}>{remOn ? `A cada ${every} h, das 8h às 20h · próximo ${nextAt}` : 'Desligado'}</span>
            </div>
            <Switch on={remOn} onChange={(v) => set({ rem: v })} label="Lembrete para beber água" />
          </div>
          <div role="radiogroup" aria-label="Intervalo do lembrete" className="grid3">
            {[1, 2, 3].map((h) => (
              <button key={h} type="button" role="radio" aria-checked={h === every} className={'chip' + (h === every ? ' on' : '')} onClick={() => set({ every: h })}>A cada {h} h</button>
            ))}
          </div>
        </section>

        <section aria-label="Registro de hoje" className="card list">
          <h2 className="h2s" style={{ margin: '12px 0 4px' }}>Hoje</h2>
          {log.length === 0 && <p className="note" style={{ padding: '6px 0 14px' }}>Nenhum registro ainda. Toque em “+ Copo” ou “+ Garrafa”.</p>}
          {[...log].reverse().map((l, i) => (
            <div key={i} className="between" style={{ padding: '11px 0', borderTop: '1px solid var(--line-soft)', fontSize: 14 }}>
              <span><span className="muted" style={{ display: 'inline-block', width: 56 }}>{l.t}</span>{l.label}</span>
              <span style={{ fontWeight: 600 }}>{l.ml} ml</span>
            </div>
          ))}
        </section>

        <section aria-label="Histórico de 7 dias" className="card">
          <div className="between" style={{ alignItems: 'baseline' }}>
            <h2 className="h2">Últimos 7 dias</h2>
            <span className="pill">{5 + (total >= WATER_GOAL ? 1 : 0)} de 7 dias na meta</span>
          </div>
          <Bars items={week} height={140} goalPx={Math.round((WATER_GOAL / 3200) * 120)} />
          <p className="note">Linha tracejada: meta de 2,6 L · média de novembro 2,45 L/dia</p>
        </section>
      </main>
    </div>
  );
}
