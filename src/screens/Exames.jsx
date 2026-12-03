import { Top, useSoon } from '../components/ui.jsx';
import { HealthTabs } from './Saude.jsx';

// [nome, valor, texto do valor, unidade, refMin, refMax, texto ref, antes, escalaMin, escalaMax]
const RAW = [
  { name: 'Hemograma', items: [
    ['Hemoglobina', 13.4, '13,4', 'g/dL', 12, 15.5, '12,0–15,5', '12,9', 10, 17],
    ['Hematócrito', 40.1, '40,1', '%', 36, 46, '36–46', '39,0', 32, 50],
    ['Leucócitos', 6200, '6.200', '/mm³', 4000, 11000, '4.000–11.000', '6.800', 2000, 13000],
    ['Plaquetas', 245, '245 mil', '/mm³', 150, 450, '150–450 mil', '251 mil', 100, 500],
  ] },
  { name: 'Metabolismo', items: [
    ['Glicemia de jejum', 94, '94', 'mg/dL', 70, 99, '70–99', '108', 60, 130],
    ['Hemoglobina glicada', 5.4, '5,4', '%', 4, 5.69, 'até 5,6', '5,9', 4, 7],
    ['Insulina de jejum', 8.6, '8,6', 'µUI/mL', 2.6, 24.9, '2,6–24,9', '17,2', 0, 30],
  ] },
  { name: 'Lipídios', items: [
    ['Colesterol LDL', 118, '118', 'mg/dL', 50, 129, 'abaixo de 130', '142', 50, 190],
    ['Triglicerídeos', 128, '128', 'mg/dL', 50, 149, 'abaixo de 150', '186', 50, 250],
  ] },
  { name: 'Hormônios e vitaminas', items: [
    ['TSH', 2.1, '2,1', 'µUI/mL', 0.4, 4, '0,4–4,0', '2,4', 0, 6],
    ['Vitamina D (25-OH)', 24, '24', 'ng/mL', 30, 100, '30–100', '21', 0, 110],
    ['Ferritina', 62, '62', 'ng/mL', 15, 150, '15–150', '48', 0, 200],
  ] },
];
const clamp = (x) => Math.max(2, Math.min(98, x));

export default function Exames() {
  const soon = useSoon();
  return (
    <div className="screen">
      <Top eyebrow="Pilar Body" title="Seus exames"><HealthTabs current="#/exames" /></Top>
      <main className="scroll">
        <section aria-label="Última coleta" className="card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span className="muted" style={{ fontSize: 13 }}>Última coleta</span>
            <span className="serif" style={{ fontSize: 26 }}>10 de novembro de 2026</span>
            <span className="muted" style={{ fontSize: 13 }}>Comparado com a coleta de junho/2026</span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="pill" style={{ fontSize: 13, padding: '6px 10px' }}>11 na faixa de referência</span>
            <span className="pill peach" style={{ fontSize: 13, padding: '6px 10px' }}>1 abaixo</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn flex1" onClick={soon('Laudo em PDF')}>Ver laudo (PDF)</button>
            <button type="button" className="btn ghost flex1" onClick={soon('Envio de exames')}>Enviar exame</button>
          </div>
        </section>

        {RAW.map((g) => (
          <section key={g.name} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h2 className="h2">{g.name}</h2>
            <div className="card list">
              {g.items.map((r) => {
                const span = r[9] - r[8];
                const low = r[1] < r[4], high = r[1] > r[5];
                const warn = low || high;
                return (
                  <div key={r[0]} className="sep-row" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 0' }}>
                    <div className="between" style={{ alignItems: 'baseline' }}>
                      <span style={{ fontSize: 15, fontWeight: 500 }}>{r[0]}</span>
                      <span style={{ fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap' }}>{r[2]} <span className="muted" style={{ fontSize: 12, fontWeight: 500 }}>{r[3]}</span></span>
                    </div>
                    <div aria-hidden="true" style={{ position: 'relative', height: 8, borderRadius: 4, background: 'var(--line-soft)' }}>
                      <div style={{ position: 'absolute', top: 0, height: 8, borderRadius: 4, left: ((r[4] - r[8]) / span) * 100 + '%', width: ((r[5] - r[4]) / span) * 100 + '%', background: '#D9CC85' }} />
                      <div style={{ position: 'absolute', top: -3, width: 14, height: 14, marginLeft: -7, borderRadius: 7, left: clamp(((r[1] - r[8]) / span) * 100) + '%', background: warn ? '#B8740F' : '#3A3620', border: '2px solid #fff', boxShadow: `0 0 0 1px ${warn ? '#B8740F' : '#3A3620'}` }} />
                    </div>
                    <div className="between">
                      <span className="small muted">Ref.: {r[6]} · antes {r[7]}</span>
                      <span className={'pill' + (warn ? ' peach' : '')} style={{ padding: '3px 8px' }}>{low ? 'Abaixo' : high ? 'Acima' : 'Na faixa'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        <p className="note">Faixas de referência variam por laboratório e por pessoa. A interpretação dos resultados é sempre feita com sua equipe Realure.</p>
      </main>
    </div>
  );
}
