// Ponte entre o app e a IA (Light). A chave da API nunca fica no app: o app chama funções no
// servidor (Supabase Edge Functions, pasta supabase/functions), que guardam a chave e falam com o Claude.
// Enquanto VITE_AI_ENDPOINT não estiver configurado (versão de teste), o Light responde com regras locais
// e a leitura automática de exames fica indisponível — nada é inventado.
import { blobToDataURL } from './files.js';

const BASE = (import.meta.env.VITE_AI_ENDPOINT || '').replace(/\/$/, '');
export const aiAvailable = !!BASE;

async function call(path, body, token) {
  const res = await fetch(`${BASE}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(res.status === 413 ? 'Arquivo grande demais para leitura.' : 'O Light não conseguiu responder agora. Tente de novo em instantes.');
  return res.json();
}

/*
 * Lê um laudo (PDF ou foto) e devolve os resultados estruturados:
 * { collectedAt: 'AAAA-MM-DD' | null, lab: string | null,
 *   results: [{ analyte: 'ldl' | null, name, value, unit, refText }], warnings: [string] }
 * O resultado volta para o paciente CONFERIR antes de salvar.
 */
export async function readExam(blob, token) {
  const dataUrl = await blobToDataURL(blob);
  const [, mediaType, data] = /^data:([^;]+);base64,(.*)$/.exec(dataUrl) || [];
  return call('ler-exame', { mediaType, data }, token);
}

/* Conversa com o Light. context = retrato do paciente (score, indicadores, agenda), já minimizado. */
export async function chatLight(messages, context, token) {
  const r = await call('light-chat', { messages, context }, token);
  return r.text;
}
