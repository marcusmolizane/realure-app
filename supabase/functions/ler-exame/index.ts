// POST /ler-exame  { mediaType, data (base64) }
// Lê um laudo (PDF ou foto) e devolve os resultados estruturados para o paciente CONFERIR.
// Não grava nada: depois da conferência, o app insere em lab_results (com RLS) ligando ao documento.
import { z } from "npm:zod";
import { zodOutputFormat } from "npm:@anthropic-ai/sdk/helpers/zod";
import { anthropic, authUser, cors, json, MODEL } from "../_shared/common.ts";

const ANALYTES = "hb (hemoglobina), ht (hematócrito), leuco (leucócitos, /mm³), plaq (plaquetas, mil/mm³), glic (glicemia de jejum, mg/dL), hba1c (hemoglobina glicada, %), insul (insulina de jejum, µUI/mL), ct (colesterol total), hdl, ldl, tg (triglicerídeos), tsh, vitd (vitamina D 25-OH, ng/mL), b12, ferr (ferritina, ng/mL), pcr (PCR ultrassensível, mg/L)";

const Result = z.object({
  collectedAt: z.string().nullable().describe("Data da coleta no formato AAAA-MM-DD, ou null se não estiver no laudo"),
  lab: z.string().nullable().describe("Nome do laboratório, se aparecer"),
  results: z.array(z.object({
    analyte: z.string().nullable().describe("Código do catálogo quando o exame corresponder a um deles; null caso contrário"),
    name: z.string().describe("Nome do exame como está no laudo"),
    value: z.number().describe("Valor numérico, convertido para a unidade do catálogo quando necessário"),
    unit: z.string(),
    refText: z.string().nullable().describe("Faixa de referência impressa no laudo"),
  })),
  warnings: z.array(z.string()).describe("Problemas de leitura: trecho ilegível, unidade convertida, valor ambíguo"),
});

const SYSTEM = `Você extrai resultados de laudos de exames laboratoriais brasileiros para um app de acompanhamento de saúde.
Transcreva apenas o que está escrito no laudo; nunca estime nem complete valores ausentes. Se algo estiver ilegível, deixe de fora e explique em warnings.
Use vírgula decimal brasileira para interpretar os números (5,4 = 5.4; 6.200 = 6200).
Catálogo de códigos (analyte): ${ANALYTES}. Quando a unidade do laudo for diferente da do catálogo, converta e registre a conversão em warnings.
Não interprete clinicamente os resultados.`;

const MAX_BYTES = 20 * 1024 * 1024;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const auth = await authUser(req);
  if (!auth) return json({ error: "não autenticado" }, 401);

  const { mediaType, data } = await req.json().catch(() => ({}));
  if (typeof data !== "string" || !data) return json({ error: "arquivo ausente" }, 400);
  if (data.length * 0.75 > MAX_BYTES) return json({ error: "arquivo grande demais" }, 413);
  const isPdf = mediaType === "application/pdf";
  if (!isPdf && !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(mediaType)) return json({ error: "formato não suportado" }, 400);

  const file = isPdf
    ? { type: "document" as const, source: { type: "base64" as const, media_type: "application/pdf" as const, data } }
    : { type: "image" as const, source: { type: "base64" as const, media_type: mediaType, data } };

  const response = await anthropic.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    system: SYSTEM,
    output_config: { effort: "medium", format: zodOutputFormat(Result) },
    messages: [{ role: "user", content: [file, { type: "text", text: "Extraia os resultados deste laudo." }] }],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) return json({ error: "não foi possível ler o laudo" }, 422);
  return json(response.parsed_output);
});
