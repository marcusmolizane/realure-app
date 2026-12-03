// Realure Health Score (0–100): um número que resume o bem-estar a partir de tudo o que o app coleta.
// Metodologia completa em docs/health-score.md. Esta mesma função roda no app e (na 0.3) no servidor.
//
// Pilares e pesos (somam 100). Pilar sem dados não conta: os pesos dos demais são redistribuídos
// e a "cobertura" mostra quanto do score está apoiado em dados reais.
//   Corpo 25 · Exames 20 · Sono 15 · Movimento 15 · Hidratação 10 · Mente 10 · Adesão ao tratamento 5

const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
const lin = (x, x0, y0, x1, y1) => clamp(y0 + ((x - x0) * (y1 - y0)) / (x1 - x0), Math.min(y0, y1), Math.max(y0, y1));
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;

export const PILLARS = [
  { id: 'corpo', label: 'Corpo', weight: 25, href: '#/saude' },
  { id: 'exames', label: 'Exames', weight: 20, href: '#/exames' },
  { id: 'sono', label: 'Sono', weight: 15, href: '#/sono' },
  { id: 'movimento', label: 'Movimento', weight: 15, href: '#/exercicios' },
  { id: 'hidratacao', label: 'Hidratação', weight: 10, href: '#/hidratacao' },
  { id: 'mente', label: 'Mente', weight: 10, href: '#/' },
  { id: 'adesao', label: 'Adesão', weight: 5, href: '#/tratamento' },
];

/* Cada função devolve { score, detail } ou null quando não há dados suficientes */
const RULES = {
  corpo: ({ body }) => {
    if (!body) return null;
    // Gordura: 100 na meta ou abaixo; perde 6 pontos por p.p. acima. Cintura (mulher): 100 até 80 cm, 20 em 102 cm.
    const fat = clamp(100 - Math.max(0, body.fat - body.fatGoal) * 6);
    const waist = lin(body.waist, 80, 100, 102, 20);
    return { score: (fat + waist) / 2, detail: `Gordura ${String(body.fat).replace('.', ',')}% (meta ${body.fatGoal}%) · cintura ${String(body.waist).replace('.', ',')} cm` };
  },
  exames: ({ labs }, statusOf) => {
    if (!labs?.length) return null;
    // Na faixa = 100; fora da faixa = 40. Média de todos os indicadores mais recentes.
    const st = labs.map((l) => statusOf(l.analyte, l.value));
    const ok = st.filter((s) => s === 'ok').length;
    return { score: avg(st.map((s) => (s === 'ok' ? 100 : 40))), detail: `${ok} de ${labs.length} indicadores na faixa de referência` };
  },
  sono: ({ sleep }) => {
    if (!sleep?.hours?.length) return null;
    // Horas: 100 com média de 7 h ou mais, 30 com 5 h. Combina com a pontuação do anel/relógio.
    const h = avg(sleep.hours);
    const hs = lin(h, 5, 30, 7, 100);
    const score = sleep.score != null ? (hs + sleep.score) / 2 : hs;
    const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
    return { score, detail: `Média de ${hh}h${String(mm).padStart(2, '0')} por noite · pontuação ${sleep.score ?? '—'}` };
  },
  movimento: ({ activity }) => {
    if (!activity) return null;
    // 60% minutos semanais (meta OMS: 150) + 40% treinos (meta do plano: 3).
    const score = Math.min(activity.minutes / 150, 1) * 60 + Math.min(activity.workouts / 3, 1) * 40;
    return { score, detail: `${activity.minutes} min e ${activity.workouts} treinos na semana` };
  },
  hidratacao: ({ water }) => {
    const days = (water?.days || []).filter((d) => d.ml != null);
    if (!days.length) return null;
    const score = avg(days.map((d) => Math.min(d.ml / water.goal, 1) * 100));
    const hit = days.filter((d) => d.ml >= water.goal).length;
    return { score, detail: `${hit} de ${days.length} dias na meta de ${(water.goal / 1000).toFixed(1).replace('.', ',')} L` };
  },
  mente: ({ mood }) => {
    if (!mood?.length) return null;
    // Humor de 1 (exausta) a 5 (ótima) nos últimos 7 dias.
    const a = avg(mood);
    return { score: ((a - 1) / 4) * 100, detail: `${mood.length} registro${mood.length > 1 ? 's' : ''} de humor na semana` };
  },
  adesao: ({ adherence }) => {
    if (!adherence?.total) return null;
    return { score: (adherence.taken / adherence.total) * 100, detail: `${adherence.taken} de ${adherence.total} doses no horário (30 dias)` };
  },
};

export function band(score) {
  if (score >= 85) return { label: 'Excelente', color: '#3A3620' };
  if (score >= 70) return { label: 'Bom', color: '#5B5638' };
  if (score >= 55) return { label: 'Atenção', color: '#B8740F' };
  return { label: 'Prioridade', color: '#A12D2D' };
}

export function computeHealthScore(snapshot, statusOf) {
  const parts = PILLARS.map((p) => {
    const r = RULES[p.id](snapshot, statusOf);
    return { ...p, available: !!r, score: r ? Math.round(r.score) : null, detail: r?.detail || 'Sem dados suficientes ainda' };
  });
  const avail = parts.filter((p) => p.available);
  const wsum = avail.reduce((s, p) => s + p.weight, 0);
  const score = wsum ? Math.round(avail.reduce((s, p) => s + p.score * p.weight, 0) / wsum) : null;
  return { score, coverage: wsum, parts, band: score != null ? band(score) : null };
}
