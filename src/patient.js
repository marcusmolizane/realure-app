// Junta os dados de uma conta de paciente: retrato, Health Score e histórico do score.
import { labStatus, snapshotFromData } from './clinical.js';
import { computeHealthScore } from './healthScore.js';

export const patientSnapshot = (user, data) => snapshotFromData(data || {}, { demo: !!user?.demo });
export const patientScore = (user, data) => computeHealthScore(patientSnapshot(user, data), labStatus);

/* Fechamentos mensais ilustrativos da paciente de demonstração */
const DEMO_HISTORY = [['2026-06-30', 61], ['2026-07-31', 66], ['2026-08-31', 72], ['2026-09-30', 77], ['2026-10-31', 82], ['2026-11-30', 86]];

/* Histórico: fechamentos (demo) + scores diários registrados pelo app (data.scoreLog = { 'AAAA-MM-DD': n }) */
export function scoreHistory(user, data) {
  const log = Object.entries(data?.scoreLog || {}).map(([date, score]) => ({ date, score }));
  const base = user?.demo ? DEMO_HISTORY.map(([date, score]) => ({ date, score })) : [];
  const all = [...base, ...log].sort((a, b) => a.date.localeCompare(b.date));
  // um ponto por mês (o último de cada mês), mais os dias do mês atual
  const byMonth = {};
  for (const p of all) byMonth[p.date.slice(0, 7)] = p;
  return Object.values(byMonth);
}
