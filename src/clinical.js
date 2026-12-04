// Catálogo de indicadores laboratoriais, dados clínicos ilustrativos e montagem do "retrato" do paciente
// usado pelo Health Score, pela carteira do profissional e pelo Light.
import { todayKey, daysAgoKey } from './store.jsx';

/* Indicadores de exames. ref = faixa de referência genérica (cada laboratório tem a sua); scale = eixo do gráfico. */
export const ANALYTES = [
  { id: 'hb', group: 'Hemograma', name: 'Hemoglobina', unit: 'g/dL', ref: [12, 15.5], refText: '12,0–15,5', scale: [10, 17], aliases: ['hemoglobina', 'hb'] },
  { id: 'ht', group: 'Hemograma', name: 'Hematócrito', unit: '%', ref: [36, 46], refText: '36–46', scale: [32, 50], aliases: ['hematocrito', 'ht'] },
  { id: 'leuco', group: 'Hemograma', name: 'Leucócitos', unit: '/mm³', ref: [4000, 11000], refText: '4.000–11.000', scale: [2000, 13000], aliases: ['leucocitos'] },
  { id: 'plaq', group: 'Hemograma', name: 'Plaquetas', unit: 'mil/mm³', ref: [150, 450], refText: '150–450 mil', scale: [100, 500], aliases: ['plaquetas'] },
  { id: 'glic', group: 'Metabolismo', name: 'Glicemia de jejum', unit: 'mg/dL', ref: [70, 99], refText: '70–99', scale: [60, 130], aliases: ['glicose', 'glicemia'] },
  { id: 'hba1c', group: 'Metabolismo', name: 'Hemoglobina glicada', unit: '%', ref: [4, 5.69], refText: 'até 5,6', scale: [4, 7], aliases: ['hba1c', 'glicada'] },
  { id: 'insul', group: 'Metabolismo', name: 'Insulina de jejum', unit: 'µUI/mL', ref: [2.6, 24.9], refText: '2,6–24,9', scale: [0, 30], aliases: ['insulina'] },
  { id: 'ct', group: 'Lipídios', name: 'Colesterol total', unit: 'mg/dL', ref: [0, 189], refText: 'abaixo de 190', scale: [100, 280], aliases: ['colesterol total'] },
  { id: 'hdl', group: 'Lipídios', name: 'Colesterol HDL', unit: 'mg/dL', ref: [40, 200], refText: 'acima de 40', scale: [20, 100], aliases: ['hdl'] },
  { id: 'ldl', group: 'Lipídios', name: 'Colesterol LDL', unit: 'mg/dL', ref: [0, 129], refText: 'abaixo de 130', scale: [50, 190], aliases: ['ldl'] },
  { id: 'tg', group: 'Lipídios', name: 'Triglicerídeos', unit: 'mg/dL', ref: [0, 149], refText: 'abaixo de 150', scale: [50, 250], aliases: ['triglicerides', 'triglicerideos'] },
  { id: 'tsh', group: 'Hormônios e vitaminas', name: 'TSH', unit: 'µUI/mL', ref: [0.4, 4], refText: '0,4–4,0', scale: [0, 6], aliases: ['tsh'] },
  { id: 'vitd', group: 'Hormônios e vitaminas', name: 'Vitamina D (25-OH)', unit: 'ng/mL', ref: [30, 100], refText: '30–100', scale: [0, 110], aliases: ['vitamina d', '25-oh'] },
  { id: 'b12', group: 'Hormônios e vitaminas', name: 'Vitamina B12', unit: 'pg/mL', ref: [200, 900], refText: '200–900', scale: [100, 1100], aliases: ['b12'] },
  { id: 'ferr', group: 'Hormônios e vitaminas', name: 'Ferritina', unit: 'ng/mL', ref: [15, 150], refText: '15–150', scale: [0, 200], aliases: ['ferritina'] },
  { id: 'pcr', group: 'Inflamação', name: 'PCR ultrassensível', unit: 'mg/L', ref: [0, 3], refText: 'abaixo de 3', scale: [0, 10], aliases: ['pcr', 'proteina c reativa'] },
];
export const ANALYTE = Object.fromEntries(ANALYTES.map((a) => [a.id, a]));
export const ANALYTE_GROUPS = [...new Set(ANALYTES.map((a) => a.group))];

/* Resultados ilustrativos da paciente fictícia (coletas de junho e novembro/2026) */
const JUN = '2026-06-12', NOV = '2026-11-10';
export const BASE_LABS = [
  ['hb', 12.9, 13.4], ['ht', 39.0, 40.1], ['leuco', 6800, 6200], ['plaq', 251, 245],
  ['glic', 108, 94], ['hba1c', 5.9, 5.4], ['insul', 17.2, 8.6],
  ['ldl', 142, 118], ['tg', 186, 128], ['tsh', 2.4, 2.1], ['vitd', 21, 24], ['ferr', 48, 62],
].flatMap(([id, a, b]) => [
  { id: 'b-' + id + '-1', analyte: id, value: a, date: JUN, source: 'clinica' },
  { id: 'b-' + id + '-2', analyte: id, value: b, date: NOV, source: 'clinica' },
]);

export const labStatus = (analyteId, value) => {
  const a = ANALYTE[analyteId];
  if (!a) return 'na';
  return value < a.ref[0] ? 'low' : value > a.ref[1] ? 'high' : 'ok';
};

export const fmtVal = (v) => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString('pt-BR') : String(Math.round(v * 100) / 100).replace('.', ','));
export const fmtDate = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
export const fmtDateShort = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);

/* Resultados do paciente agrupados por indicador e ordenados por data (na demonstração, somados aos ilustrativos) */
export function labSeries(labsState, { demo = false } = {}) {
  const all = [...(demo ? BASE_LABS : []), ...((labsState && labsState.results) || [])];
  const by = {};
  for (const r of all) (by[r.analyte] = by[r.analyte] || []).push(r);
  for (const k in by) by[k].sort((a, b) => a.date.localeCompare(b.date));
  return by;
}
export const latestLabs = (series) => Object.entries(series).map(([id, list]) => ({ analyte: id, ...list[list.length - 1] }));

/* Composição corporal (ilustrativa) */
export const BODY = {
  months: ['Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov'],
  peso: [82.4, 80.9, 79.1, 77.8, 76.2, 75.0],
  gordura: [38.2, 37.0, 35.6, 34.4, 33.0, 31.7],
  magra: [50.9, 51.0, 50.9, 51.0, 51.1, 51.2],
  cintura: [98, 96, 94, 92, 90.5, 89],
  fatGoal: 28,
};
export const SLEEP_HOURS = [7.2, 6.4, 7.3, 7.1, 7.5, 7.0, 6.2];
export const SLEEP_SCORES = [82, 70, 84, 80, 86, 79, 74];
export const WATER_GOAL = 2600;
const DEMO_WATER_PAST = [2700, 2400, 2650, 2900, 2600, 2750]; // 6 dias anteriores (só na conta de demonstração)
export const MOODS = ['Exausta', 'Cansada', 'Ok', 'Bem', 'Ótima'];

/* Retrato do paciente a partir dos dados salvos da conta.
 * Conta real: só o que foi registrado (pilar sem dados fica de fora do score).
 * Demonstração: completa com corpo, sono, treinos e adesão ilustrativos. */
export function snapshotFromData(d, { demo } = {}) {
  const water = d.water || {};
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const k = daysAgoKey(i);
    const ml = (water[k]?.log || []).reduce((a, l) => a + l.ml, 0);
    const demoMl = demo && i > 0 ? DEMO_WATER_PAST[6 - i] : null;
    days.push({ date: k, ml: water[k] ? ml : demoMl });
  }
  const moodMap = d.mood || {};
  const moods = [];
  for (let i = 6; i >= 0; i--) { const v = moodMap[daysAgoKey(i)]?.value; if (v) moods.push(MOODS.indexOf(v) + 1); }
  const added = d.exercicios?.added || [];
  const weekAgo = daysAgoKey(6);
  const recent = demo ? added : added.filter((h) => h.at && h.at.slice(0, 10) >= weekAgo);
  const extraMin = recent.reduce((a, h) => a + (h.min || 0), 0);
  const medsMap = d.medsToday || {};
  const takenToday = Object.values(medsMap[todayKey()]?.taken || {}).filter(Boolean).length;
  const series = labSeries(d.labs, { demo });
  if (demo) {
    return {
      body: { fat: BODY.gordura[5], fatGoal: BODY.fatGoal, waist: BODY.cintura[5], weight: BODY.peso[5], weightDelta: BODY.peso[5] - BODY.peso[0] },
      labs: latestLabs(series),
      sleep: { hours: SLEEP_HOURS, score: SLEEP_SCORES[6] },
      water: { days, goal: WATER_GOAL },
      activity: { minutes: 150 + extraMin, workouts: 3 + added.length },
      mood: moods,
      adherence: { taken: 32 + takenToday, total: 34 + takenToday },
    };
  }
  const medDays = Object.entries(medsMap).filter(([k]) => k >= weekAgo);
  return {
    body: null,
    labs: latestLabs(series),
    sleep: null,
    water: { days, goal: WATER_GOAL },
    activity: recent.length ? { minutes: extraMin, workouts: recent.length } : null,
    mood: moods,
    adherence: medDays.length ? { taken: medDays.filter(([, v]) => Object.values(v?.taken || {}).some(Boolean)).length, total: medDays.length } : null,
  };
}
