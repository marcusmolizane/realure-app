import { useScreen, todayKey } from '../store.jsx';
import { Top } from '../components/ui.jsx';
import { upcomingAppointments, apptDay, apptMon, apptDM } from '../data.js';

const SPECS = [
  { id: 'med', label: 'Médico', ini: 'FC', name: 'Dr. Frederico Chaves', role: 'Médico responsável', appt: 'Consulta médica' },
  { id: 'nut', label: 'Nutrição', ini: 'NU', name: '[Nome da nutricionista]', role: 'Nutricionista', appt: 'Nutrição' },
  { id: 'psi', label: 'Psicologia', ini: 'PS', name: '[Nome da psicóloga]', role: 'Psicóloga', appt: 'Psicologia' },
  { id: 'edf', label: 'Educação física', ini: 'EF', name: '[Nome do educador físico]', role: 'Educador físico', appt: 'Educação física' },
];
const WD = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

// Próximos 6 dias úteis (sem domingos), a partir de amanhã
function nextDays() {
  const out = [];
  const d = new Date();
  while (out.length < 6) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) out.push(new Date(d));
  }
  return out;
}

export default function Agenda() {
  const [s, set] = useScreen('agenda');
  const booked = s.booked || [];
  const days = nextDays();
  const spec = s.spec || 'nut';
  const specIdx = SPECS.findIndex((d) => d.id === spec);
  const cur = SPECS[specIdx];
  const mode = s.mode || 'Presencial';
  const dayIdx = Math.min(s.day ?? 1, days.length - 1);
  const day = days[dayIdx];
  const dayKey = todayKey(day);
  const slots = day.getDay() === 6 ? ['08:00', '09:30', '11:00'] : ['08:00', '09:30', '11:00', '14:00', '15:30', '17:00'];
  const taken = (t) => booked.some((b) => b.date === dayKey && b.time === t);
  const off = (t, i) => (i + day.getDate() + specIdx) % 3 === 0 || taken(t);
  const time = s.time && !off(s.time, slots.indexOf(s.time)) ? s.time : null;
  const label = `${WD[day.getDay()].toLowerCase()}, ${String(day.getDate()).padStart(2, '0')}/${String(day.getMonth() + 1).padStart(2, '0')}`;
  const upcoming = upcomingAppointments(booked);
  const monthLabel = MONTHS[days[0].getMonth()] + (days[5].getMonth() !== days[0].getMonth() ? ' / ' + MONTHS[days[5].getMonth()] : '');

  const confirm = () => {
    if (!time) return;
    const appt = { id: Date.now(), date: dayKey, time, title: cur.appt, who: cur.name, note: cur.name, mode };
    set({ booked: [...booked, appt], time: null, confirmed: appt });
  };
  const cancel = (id) => {
    if (!window.confirm('Cancelar esta consulta?')) return;
    set({ booked: booked.filter((b) => b.id !== id), confirmed: null });
  };
  const pick = (patch) => set({ ...patch, confirmed: null });

  return (
    <div className="screen">
      <Top eyebrow="Agenda" title="Suas consultas" />
      <main className="scroll" style={{ gap: 18 }}>
        <section aria-label="Próximas consultas" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h2 className="h2s" style={{ textTransform: 'uppercase', letterSpacing: '0.06em' }}>Suas próximas consultas</h2>
          {upcoming.length === 0 && <p className="note">Nenhuma consulta marcada.</p>}
          {upcoming.map((u) => (
            <div key={u.id || u.date + u.time} className="card" style={{ flexDirection: 'row', alignItems: 'center', padding: '12px 14px', borderRadius: 16, borderColor: s.confirmed?.id && s.confirmed.id === u.id ? 'var(--olive-dk)' : undefined }}>
              <div style={{ width: 48, height: 52, flexShrink: 0, borderRadius: 12, background: 'var(--butter)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 18, fontWeight: 600, lineHeight: 1 }}>{apptDay(u)}</span>
                <span style={{ fontSize: 11, fontWeight: 600 }}>{apptMon(u)}</span>
              </div>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{u.title}</span>
                <span className="muted" style={{ fontSize: 13 }}>{u.note} · {u.time}</span>
                {u.id && <button type="button" onClick={() => cancel(u.id)} style={{ alignSelf: 'flex-start', background: 'none', border: 'none', padding: '4px 0 0', fontSize: 12, fontWeight: 600, color: '#A12D2D' }}>Cancelar</button>}
              </div>
              <span className="pill" style={{ background: 'var(--cream)', color: 'var(--ink)', padding: '4px 8px' }}>{u.mode}</span>
            </div>
          ))}
        </section>

        <section aria-label="Agendar nova consulta" className="card" style={{ padding: '18px 16px', gap: 18, borderRadius: 22 }}>
          <h2 className="serif" style={{ margin: 0, fontSize: 28 }}>Agendar consulta</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span id="lbl-esp" className="h2s">Especialidade</span>
            <div role="radiogroup" aria-labelledby="lbl-esp" className="grid2" style={{ gap: 8 }}>
              {SPECS.map((d) => (
                <button key={d.id} type="button" role="radio" aria-checked={d.id === spec} className={'chip' + (d.id === spec ? ' on' : '')} style={{ minHeight: 48, fontSize: 14 }} onClick={() => pick({ spec: d.id, time: null })}>{d.label}</button>
              ))}
            </div>
          </div>

          <div className="row" style={{ padding: 12, borderRadius: 14, background: 'var(--cream)' }}>
            <div aria-hidden="true" className="avatar" style={{ width: 40, height: 40, fontSize: 14 }}>{cur.ini}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{cur.name}</span>
              <span className="muted" style={{ fontSize: 13 }}>{cur.role}</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span id="lbl-mod" className="h2s">Formato</span>
            <div role="radiogroup" aria-labelledby="lbl-mod" className="seg" style={{ gridTemplateColumns: '1fr 1fr', borderRadius: 12 }}>
              {['Presencial', 'Online'].map((m) => (
                <button key={m} type="button" role="radio" aria-checked={m === mode} className={m === mode ? 'on' : ''} onClick={() => pick({ mode: m })}>{m}</button>
              ))}
            </div>
            <span className="small muted">{mode === 'Presencial' ? 'Clínica Realure · São João da Boa Vista' : 'O link da videochamada chega no app e por WhatsApp'}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span id="lbl-dia" className="h2s">{monthLabel}</span>
            <div role="radiogroup" aria-labelledby="lbl-dia" style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 6 }}>
              {days.map((d, i) => (
                <button key={i} type="button" role="radio" aria-checked={i === dayIdx} aria-label={`${WD[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()].toLowerCase()}`}
                  className={'chip' + (i === dayIdx ? ' on' : '')} style={{ minHeight: 60, padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}
                  onClick={() => pick({ day: i, time: null })}>
                  <span style={{ fontSize: 11, fontWeight: 500 }}>{WD[d.getDay()]}</span>
                  <span style={{ fontSize: 18, fontWeight: 600 }}>{String(d.getDate()).padStart(2, '0')}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span id="lbl-hora" className="h2s">Horários disponíveis</span>
            <div role="radiogroup" aria-labelledby="lbl-hora" className="grid3">
              {slots.map((t, i) => (
                <button key={t} type="button" role="radio" aria-checked={t === time} disabled={off(t, i)} className={'chip' + (t === time ? ' on' : '')} style={{ minHeight: 44, fontSize: 14 }} onClick={() => pick({ time: t })}>{t}</button>
              ))}
            </div>
          </div>

          {s.confirmed ? (
            <div role="status" className="row" style={{ alignItems: 'flex-start', gap: 10, padding: '12px 14px', borderRadius: 14, background: 'var(--beige)', color: 'var(--olive-dk)' }}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3A3620" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}><path d="M20 6 9 17l-5-5" /></svg>
              <span style={{ fontSize: 14, lineHeight: 1.4 }}><strong>Consulta agendada.</strong> {s.confirmed.title} · {apptDM(s.confirmed)} às {s.confirmed.time} · {s.confirmed.mode}. Você receberá um lembrete 24 h antes.</span>
            </div>
          ) : (
            <button type="button" className="btn lg" disabled={!time} onClick={confirm}>{time ? `Confirmar ${label} às ${time}` : 'Escolha um horário'}</button>
          )}
        </section>
      </main>
    </div>
  );
}
