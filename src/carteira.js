// Carteira de pacientes do profissional.
// Conta do servidor: a lista vem de care_team (vínculo feito pelo próprio paciente) e o banco só devolve
// pacientes vinculados, com consentimento ativo e com o registro do profissional conferido pela clínica (RLS).
// Conta de demonstração: pacientes fictícios + contas de paciente deste aparelho que autorizaram o compartilhamento.
import { useEffect, useState } from 'react';
import { labStatus, latestLabs, labSeries, WATER_GOAL } from './clinical.js';
import { computeHealthScore } from './healthScore.js';
import { patientScore, patientSnapshot } from './patient.js';
import { readAccountData, readAllUsers, read } from './store.jsx';
import { upcomingAppointments } from './data.js';

const baseLatest = latestLabs(labSeries({}, { demo: true }));
function synthSnap({ fat, goal = 28, waist, labs = {}, sleepH, sleepScore, minutes, workouts, water, mood, adh }) {
  return {
    body: { fat, fatGoal: goal, waist },
    labs: baseLatest.map((l) => (labs[l.analyte] != null ? { ...l, value: labs[l.analyte] } : l)),
    sleep: { hours: Array(7).fill(sleepH), score: sleepScore },
    water: { days: water.map((ml) => ({ ml })), goal: WATER_GOAL },
    activity: { minutes, workouts },
    mood,
    adherence: { taken: adh[0], total: adh[1] },
  };
}

/* Pacientes fictícios (nomes e dados inventados) */
const SYNTH = [
  { id: 's-carla', name: 'Carla Mendes', age: 41, plan: 'Plano Semestral', since: '2026-03-02', lastSeen: 0, next: ['2026-12-04', '10:00', 'Retorno médico'],
    snap: { fat: 29.1, waist: 82, labs: {}, sleepH: 7.4, sleepScore: 86, minutes: 190, workouts: 4, water: [2600, 2700, 2800, 2500, 2650, 2700, 2600], mood: [4, 5, 4, 4, 5], adh: [30, 30] } },
  { id: 's-paulo', name: 'Paulo Henrique Lima', age: 52, plan: 'Plano Anual', since: '2026-01-20', lastSeen: 6, next: null,
    snap: { fat: 31, goal: 22, waist: 104, labs: { glic: 118, hba1c: 6.3, ldl: 168, tg: 240 }, sleepH: 5.6, sleepScore: 61, minutes: 40, workouts: 1, water: [1500, 1300, 1800, 1200, 1400, 1600, 1500], mood: [2, 3, 2], adh: [18, 28] } },
  { id: 's-juliana', name: 'Juliana Ferraz', age: 34, plan: 'Plano Trimestral', since: '2026-09-14', lastSeen: 1, next: ['2026-12-09', '15:30', 'Nutrição'],
    snap: { fat: 33.5, waist: 88, labs: { ferr: 11, hb: 11.6 }, sleepH: 6.8, sleepScore: 75, minutes: 120, workouts: 2, water: [2200, 2400, 2100, 2600, 2300, 2500, 2400], mood: [3, 4, 3, 4], adh: [25, 28] } },
  { id: 's-roberto', name: 'Roberto Antunes', age: 47, plan: 'Plano Semestral', since: '2026-05-05', lastSeen: 2, next: ['2026-12-07', '08:00', 'Aplicação semanal'],
    snap: { fat: 26, goal: 22, waist: 96, labs: { ldl: 138, vitd: 28 }, sleepH: 6.5, sleepScore: 72, minutes: 150, workouts: 3, water: [2500, 2300, 2600, 2400, 2700, 2200, 2500], mood: [4, 3, 4, 4], adh: [27, 28] } },
  { id: 's-marina', name: 'Marina Okada', age: 29, plan: 'Plano Trimestral', since: '2026-10-01', lastSeen: 9, next: null,
    snap: { fat: 30.2, waist: 79, labs: { tsh: 5.1 }, sleepH: 6.1, sleepScore: 66, minutes: 60, workouts: 1, water: [1800, 2000, 1600, 1900, 2100, 1700, 1800], mood: [2, 2, 3], adh: [12, 20] } },
];

const dayMs = 86400000;
const daysSince = (iso) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / dayMs) : null);

const lastSeenOf = (data, fallbackIso) => {
  const days = Object.keys({ ...(data.water || {}), ...(data.mood || {}), ...(data.medsToday || {}) }).sort();
  return days.length ? daysSince(days.at(-1) + 'T12:00') : daysSince(fallbackIso);
};

function alertsFor(hs, snap, lastSeen, nextAppt) {
  const out = [];
  const off = (snap.labs || []).filter((l) => labStatus(l.analyte, l.value) !== 'ok');
  if (off.length) out.push({ level: off.length >= 3 ? 'alta' : 'media', text: `${off.length} exame${off.length > 1 ? 's' : ''} fora da referência` });
  const adh = hs.parts.find((p) => p.id === 'adesao');
  if (adh?.available && adh.score < 80) out.push({ level: 'alta', text: `Adesão ${adh.score}%` });
  const mente = hs.parts.find((p) => p.id === 'mente');
  if (mente?.available && mente.score < 40) out.push({ level: 'media', text: 'Humor baixo na semana' });
  if (lastSeen != null && lastSeen >= 5) out.push({ level: 'media', text: `Sem registros há ${lastSeen} dias` });
  if (!nextAppt) out.push({ level: 'baixa', text: 'Sem retorno marcado' });
  return out;
}

/* Lista da carteira, já com score e alertas. Ordem: quem precisa de atenção primeiro. */
export function loadCarteira({ includeSynthetic }) {
  const users = readAllUsers();
  const list = [];
  for (const u of Object.values(users)) {
    if (u.role !== 'paciente') continue;
    const consent = [...(u.consents || [])].reverse().find((c) => c.type === 'dados_saude');
    if (!consent?.granted) continue;
    if (u.demo && !includeSynthetic) continue;
    const data = readAccountData(u.email);
    const snap = patientSnapshot(u, data);
    const hs = patientScore(u, data);
    const next = upcomingAppointments((data.agenda || {}).booked)[0] || null;
    const lastSeen = u.demo ? 0 : lastSeenOf(data, u.createdAt);
    list.push({ id: u.email, local: true, user: u, data, name: u.name, photo: u.photo, birth: u.profile?.birth, plan: u.demo ? 'Plano Semestral' : 'Novo paciente', since: u.createdAt,
      hs, snap, next, lastSeen, alerts: alertsFor(hs, snap, lastSeen, next) });
  }
  if (includeSynthetic) {
    for (const p of SYNTH) {
      const snap = synthSnap(p.snap);
      const hs = computeHealthScore(snap, labStatus);
      const next = p.next ? { date: p.next[0], time: p.next[1], title: p.next[2] } : null;
      list.push({ ...p, synthetic: true, hs, snap, next, alerts: alertsFor(hs, snap, p.lastSeen, next) });
    }
  }
  return byUrgency(list);
}

const weight = { alta: 3, media: 2, baixa: 1 };
const urgency = (p) => p.alerts.reduce((s, a) => s + weight[a.level], 0) * 10 + (100 - (p.hs.score ?? 50));
const byUrgency = (list) => list.sort((a, b) => urgency(b) - urgency(a));

/* Pacientes vindos do servidor, no mesmo formato da carteira local */
function fromServer(rows) {
  return byUrgency(rows.map((r) => {
    const user = { name: r.name, role: 'paciente' };
    const snap = patientSnapshot(user, r.data);
    const hs = patientScore(user, r.data);
    const next = upcomingAppointments((r.data.agenda || {}).booked)[0] || null;
    const lastSeen = lastSeenOf(r.data, r.since);
    return { id: r.id, cloud: true, user, data: r.data, name: r.name, birth: r.birth, plan: 'Paciente', since: r.since, hs, snap, next, lastSeen, alerts: alertsFor(hs, snap, lastSeen, next) };
  }));
}

/* Carteira para as telas: { list, loading, error } */
export function useCarteira(user) {
  const [state, setState] = useState(() => (user.cloud ? { list: [], loading: true } : { list: loadCarteira({ includeSynthetic: !!user.demo }), loading: false }));
  useEffect(() => {
    if (!user.cloud) return;
    let alive = true;
    import('./cloud.js').then(({ loadPatients, friendly }) => loadPatients(user.id)
      .then((rows) => alive && setState({ list: fromServer(rows), loading: false }))
      .catch((err) => alive && setState({ list: [], loading: false, error: friendly(err) })));
    return () => { alive = false; };
  }, [user.cloud, user.id]);
  return state;
}

/* Registro de acesso (LGPD: quem viu os dados de quem, e quando). Fica com o paciente. */
const ACCESS = (email) => 'realure.access.' + email;
export function logAccess(patientId, pro, cloud) {
  if (!patientId || patientId.startsWith('s-')) return;
  if (cloud) { import('./cloud.js').then(({ logView }) => logView(patientId, 'resumo de saúde')); return; }
  try {
    const list = read(ACCESS(patientId), []);
    list.push({ at: new Date().toISOString(), who: pro.name, council: pro.pro ? `${pro.pro.council} ${pro.pro.number}/${pro.pro.uf}` : '', what: 'Visualizou o resumo de saúde' });
    localStorage.setItem(ACCESS(patientId), JSON.stringify(list.slice(-200)));
  } catch { /* sem espaço: não bloqueia o atendimento */ }
}
export const readAccessLog = (email) => read(ACCESS(email), []);

