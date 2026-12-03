// Dados ilustrativos do protótipo (paciente fictícia) e utilitários compartilhados entre telas.

export const WATER_GOAL = 2600;

export const fmtL = (ml, dec = 2) => (ml / 1000).toFixed(dec).replace('.', ',');
export const fmtNum = (n) => n.toLocaleString('pt-BR');
export const nowHM = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export function todayLong() {
  const s = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  // "quinta-feira, 3 de dezembro" → "Quinta, 3 de dezembro"
  return s.replace('-feira', '').replace(/^./, (c) => c.toUpperCase());
}

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

// Medicação em destaque no Início (a dose noturna de hoje)
export const TODAY_MED = { id: 'vitd', time: '20:00', name: 'Vitamina D3', how: '1 cápsula' };

// Consultas já marcadas no protótipo
export const BASE_APPOINTMENTS = [
  { date: '2026-12-03', time: '14:30', title: 'Retorno médico', who: 'Dr. Frederico Chaves', note: 'Dr. Frederico Chaves', mode: 'Presencial' },
  { date: '2026-12-10', time: '09:00', title: 'Nutrição', who: 'Nutricionista', note: 'Retorno quinzenal', mode: 'Online' },
];

const MON = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
export const apptDay = (a) => a.date.slice(8, 10);
export const apptMon = (a) => MON[+a.date.slice(5, 7) - 1];
export const apptDM = (a) => a.date.slice(8, 10) + '/' + a.date.slice(5, 7);

/* Consultas futuras (marcadas no protótipo + agendadas no app), da mais próxima para a mais distante */
export function upcomingAppointments(booked = []) {
  const n = new Date();
  const p2 = (x) => String(x).padStart(2, '0');
  const now = `${n.getFullYear()}-${p2(n.getMonth() + 1)}-${p2(n.getDate())} ${p2(n.getHours())}:${p2(n.getMinutes())}`;
  return [...booked, ...BASE_APPOINTMENTS]
    .filter((a) => a.date + ' ' + a.time >= now)
    .sort((a, b) => (a.date + ' ' + a.time).localeCompare(b.date + ' ' + b.time));
}

export const PILLAR_TAG = {
  BODY: { bg: '#F3E6A6', fg: '#161512' },
  MIND: { bg: '#EFEBD3', fg: '#3A3620' },
  SOCIAL: { bg: '#FCE5CD', fg: '#7A3E0E' },
  FITNESS: { bg: '#E9E4D0', fg: '#3A3620' },
};
