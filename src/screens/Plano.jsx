import { Icon, TopBack, useSoon } from '../components/ui.jsx';

const ITEMS = [
  ['Consultas médicas', 5, 6],
  ['Consultas de nutrição', 10, 12],
  ['Sessões de psicologia', 8, 12],
  ['Bioimpedâncias', 6, 6],
  ['Painéis de exames laboratoriais', 2, 2],
  ['Aplicações na clínica', 22, 26],
];
export const TEAM = [
  { ini: 'FC', name: 'Dr. Frederico Chaves', role: 'Médico responsável' },
  { ini: 'NU', name: '[Nome da nutricionista]', role: 'Nutrição' },
  { ini: 'PS', name: '[Nome da psicóloga]', role: 'Psicologia' },
  { ini: 'EF', name: '[Nome do educador físico]', role: 'Educação física' },
];

export default function Plano() {
  const soon = useSoon();
  return (
    <div className="screen">
      <TopBack eyebrow="Acompanhamento" title="Planos ativos" />
      <main className="scroll">
        <section aria-label="Plano Semestral" className="card" style={{ padding: 0, gap: 0, overflow: 'hidden', borderRadius: 22 }}>
          <div className="hero" style={{ borderRadius: 0, gap: 10 }}>
            <div className="between">
              <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--olive)' }}>Realure Health</span>
              <span className="pill white">Ativo</span>
            </div>
            <h2 className="serif" style={{ margin: 0, fontSize: 32, lineHeight: 1.05 }}>Plano Semestral</h2>
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>15/06/2026 a 15/12/2026 · mês 6 de 6</p>
            <div className="bar" style={{ height: 6, background: 'rgba(22,21,18,0.12)' }}><div style={{ width: '92%' }} /></div>
          </div>
          <div style={{ padding: '8px 20px 16px' }}>
            <h3 className="h2s" style={{ margin: '12px 0 4px' }}>Incluído no seu plano</h3>
            {ITEMS.map(([name, used, total]) => (
              <div key={name} className="sep-row" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="between" style={{ alignItems: 'baseline' }}>
                  <span style={{ fontSize: 15, fontWeight: 500 }}>{name}</span>
                  <span className="muted" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{used} de {total}</span>
                </div>
                <div className="bar" style={{ height: 6 }}><div style={{ width: Math.round((used / total) * 100) + '%' }} /></div>
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Programa Movimento" className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <div className="icon-box"><Icon.run /></div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 15, fontWeight: 600 }}>Programa Movimento</span>
            <span className="muted" style={{ fontSize: 13 }}>Educação física · mensal · renova em 05/12</span>
          </div>
          <span className="pill">Ativo</span>
        </section>

        <section aria-label="Renovação" style={{ background: 'var(--peach)', borderRadius: 20, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--peach-ink)' }}>Seu plano termina em 15/12</span>
          <h2 className="serif" style={{ margin: 0, fontSize: 26, lineHeight: 1.15 }}>Continue sua jornada com a mesma equipe</h2>
          <p style={{ margin: 0, fontSize: 14, color: '#4A3A20', lineHeight: 1.45 }}>Você já reduziu 7,7 kg de gordura sem perder massa magra. A próxima fase é consolidar o resultado.</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn white flex1" onClick={soon('Opções de plano')}>Ver opções de plano</button>
            <button type="button" className="btn ghost flex1" onClick={soon('Falar com a clínica')}>Falar com a clínica</button>
          </div>
        </section>

        <section aria-label="Sua equipe" className="card">
          <h2 className="h2">Sua equipe</h2>
          {TEAM.map((p) => (
            <div key={p.ini} className="row">
              <div aria-hidden="true" className="avatar" style={{ width: 40, height: 40, fontSize: 14 }}>{p.ini}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <span style={{ fontSize: 15, fontWeight: 500 }}>{p.name}</span>
                <span className="muted" style={{ fontSize: 13 }}>{p.role}</span>
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
