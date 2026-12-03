import { useMemo, useState } from 'react';
import { useStore, todayKey } from '../store.jsx';
import { Top } from '../components/ui.jsx';
import { loadCarteira } from '../carteira.js';

const WD = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/* Agenda do profissional: consultas dos pacientes da carteira nos próximos 14 dias */
export default function ProAgenda() {
  const { user } = useStore();
  const all = useMemo(() => loadCarteira({ includeSynthetic: !!user.demo }), [user.demo]);
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  const [sel, setSel] = useState(todayKey());
  const appts = all.filter((p) => p.next).map((p) => ({ ...p.next, patient: p }));
  const ofDay = appts.filter((a) => a.date === sel).sort((a, b) => a.time.localeCompare(b.time));
  const count = (k) => appts.filter((a) => a.date === k).length;

  return (
    <div className="screen">
      <Top eyebrow="Agenda" title="Seus atendimentos" />
      <main className="scroll">
        <div role="tablist" aria-label="Dia" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
          {days.map((d) => {
            const k = todayKey(d), on = k === sel, n = count(k);
            return (
              <button key={k} type="button" role="tab" aria-selected={on} aria-label={`${WD[d.getDay()]} ${d.getDate()}, ${n} atendimento${n === 1 ? '' : 's'}`} onClick={() => setSel(k)}
                className={'chip' + (on ? ' on' : '')} style={{ flexShrink: 0, width: 56, minHeight: 68, flexDirection: 'column', gap: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 11 }}>{WD[d.getDay()]}</span>
                <span style={{ fontSize: 18, fontWeight: 600 }}>{d.getDate()}</span>
                <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 3, background: n ? 'currentColor' : 'transparent' }} />
              </button>
            );
          })}
        </div>
        {ofDay.length ? ofDay.map((a) => (
          <a key={a.patient.id} href={'#/paciente?id=' + encodeURIComponent(a.patient.id)} className="card" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, textDecoration: 'none', color: 'inherit' }}>
            <span style={{ width: 52, fontSize: 16, fontWeight: 600, textAlign: 'center' }}>{a.time}</span>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2, borderLeft: '1px solid var(--line-soft)', paddingLeft: 12 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{a.patient.name}</span>
              <span className="small muted">{a.title} · score {a.patient.hs.score ?? '—'}</span>
            </div>
          </a>
        )) : <p className="note" style={{ textAlign: 'center', padding: 20 }}>Nenhum atendimento neste dia.</p>}
        <p className="note">Na próxima etapa, os agendamentos feitos pelo WhatsApp da clínica entram aqui automaticamente.</p>
      </main>
    </div>
  );
}
