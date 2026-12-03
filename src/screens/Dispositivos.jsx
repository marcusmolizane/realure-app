import { useScreen, useStore } from '../store.jsx';
import { Icon, SwitchRow, TopBack } from '../components/ui.jsx';
import { nowHM } from '../data.js';

const CATALOG = [
  { id: 'oura', name: 'Oura Ring', kind: 'Anel inteligente', ring: true, data: ['Sono', 'SpO₂', 'FC de repouso', 'VFC', 'Temperatura'], meta: 'Anel · bateria 64%', time: '07:42' },
  { id: 'apple', name: 'Apple Watch', kind: 'Relógio, via Apple Saúde', ring: false, data: ['Passos', 'Treinos', 'Batimentos', 'Calorias ativas', 'SpO₂'], meta: 'Relógio · via Apple Saúde', time: '09:30' },
  { id: 'galaxyring', name: 'Samsung Galaxy Ring', kind: 'Anel inteligente, via Samsung Health', ring: true, data: ['Sono', 'SpO₂', 'Batimentos', 'Temperatura'], meta: 'Anel · via Samsung Health' },
  { id: 'ultrahuman', name: 'Ultrahuman Ring', kind: 'Anel inteligente', ring: true, data: ['Sono', 'Batimentos', 'VFC', 'Temperatura'], meta: 'Anel' },
  { id: 'garmin', name: 'Garmin', kind: 'Relógio, via Garmin Connect', ring: false, data: ['Treinos', 'Passos', 'Sono', 'SpO₂'], meta: 'Relógio · via Garmin Connect' },
  { id: 'galaxywatch', name: 'Samsung Galaxy Watch', kind: 'Relógio, via Samsung Health', ring: false, data: ['Treinos', 'Passos', 'Sono', 'SpO₂'], meta: 'Relógio · via Samsung Health' },
  { id: 'hc', name: 'Health Connect', kind: 'Android: Fitbit, Pixel Watch e outros', ring: false, data: ['Atividade', 'Sono', 'Batimentos'], meta: 'Hub de saúde do Android' },
];
const SHARES = [
  { id: 'sleep', label: 'Sono e sinais vitais', hint: 'Sono, oxigenação, batimentos, temperatura', def: true },
  { id: 'act', label: 'Atividade e treinos', hint: 'Passos, treinos, calorias ativas', def: true },
  { id: 'cycle', label: 'Ciclo menstrual', hint: 'Do app de saúde do celular', def: false },
  { id: 'weight', label: 'Peso de balanças conectadas', hint: 'Complementa a bioimpedância da clínica', def: true },
];

export default function Dispositivos() {
  const [s, set] = useScreen('dispositivos');
  const { showToast } = useStore();
  const on = s.on || { oura: true, apple: true };
  const synced = s.synced || {};
  const sh = s.sh || {};
  const setOn = (id, v) => set({ on: { ...on, [id]: v } });
  const connected = CATALOG.filter((c) => on[c.id]);
  const available = CATALOG.filter((c) => !on[c.id]);

  return (
    <div className="screen">
      <TopBack eyebrow="Integrações" title="Anel e relógio" back="#/perfil" />
      <main className="scroll" style={{ paddingTop: 8 }}>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: 'var(--olive-dk)' }}>Conecte seu anel ou relógio inteligente para acompanhar sono, oxigenação, batimentos e atividade sem precisar anotar nada.</p>
        <p className="note" style={{ background: 'var(--beige)', padding: '10px 12px', borderRadius: 12 }}>Versão de teste: as conexões são simuladas. A leitura real dos aparelhos chega com o app nas lojas.</p>

        <section aria-label="Conectados" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="eyebrow" style={{ margin: 0 }}>Conectados</h2>
          {connected.length === 0 && <p className="note">Nenhum aparelho conectado.</p>}
          {connected.map((c) => (
            <article key={c.id} className="card">
              <div className="row">
                <div className="avatar" style={{ width: 44, height: 44 }}>{c.ring ? <Icon.ring /> : <Icon.watch />}</div>
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{c.name}</span>
                  <span className="small muted">{c.meta} · sincronizado {synced[c.id] ? 'às ' + synced[c.id] : c.time ? 'às ' + c.time : 'agora'}</span>
                </div>
                <span className="row" style={{ gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--olive-dk)' }}><span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 4, background: '#7C9A3A' }} />Ativo</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {c.data.map((d) => <span key={d} style={{ fontSize: 12, padding: '4px 10px', borderRadius: 999, background: 'var(--cream)', border: '1px solid var(--line-soft)' }}>{d}</span>)}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn sm flex1" style={{ borderRadius: 12 }} onClick={() => { set({ synced: { ...synced, [c.id]: nowHM() } }); showToast(c.name + ' sincronizado.'); }}>{synced[c.id] ? 'Sincronizado' : 'Sincronizar agora'}</button>
                <button type="button" className="btn sm flex1" style={{ borderRadius: 12, background: 'transparent', border: '1px solid var(--line)' }} onClick={() => setOn(c.id, false)}>Desconectar</button>
              </div>
            </article>
          ))}
          <a href="#/sono" className="btn between" style={{ minHeight: 48, borderRadius: 14, padding: '0 16px' }}>Ver sono, oxigenação e batimentos<Icon.chevron /></a>
        </section>

        <section aria-label="Disponíveis" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="eyebrow" style={{ margin: 0 }}>Disponíveis para conectar</h2>
          <div className="card list">
            {available.map((c) => (
              <div key={c.id} className="row sep-row">
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{c.name}</span>
                  <span className="small muted">{c.kind}</span>
                </div>
                <button type="button" className="btn ghost sm" style={{ minHeight: 36 }} onClick={() => { setOn(c.id, true); showToast(c.name + ' conectado (simulação).'); }}>Conectar</button>
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Compartilhamento com a equipe" className="card list" style={{ padding: '6px 16px' }}>
          <h2 className="h2s" style={{ margin: '12px 0 4px' }}>O que sua equipe pode ver</h2>
          {SHARES.map((d) => {
            const v = sh[d.id] ?? d.def;
            return <SwitchRow key={d.id} label={d.label} hint={d.hint} on={v} onChange={(x) => set({ sh: { ...sh, [d.id]: x } })} />;
          })}
          <p className="note" style={{ padding: '8px 0 12px' }}>Seus dados são tratados conforme a LGPD. Você pode revogar o acesso a qualquer momento.</p>
        </section>
      </main>
    </div>
  );
}
