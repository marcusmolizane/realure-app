// POST /light-chat  { messages: [{role, content}], context }
// Conversa do Light, o agente de bem-estar. O contexto vem minimizado do app (sem CPF, contato ou arquivos).
import { anthropic, authUser, cors, json, MODEL } from "../_shared/common.ts";

const SYSTEM = `Você é o Light, agente de bem-estar da Realure, uma clínica de medicina do estilo de vida.
Fale em português do Brasil, com calor e objetividade, em poucas frases. Trate a pessoa pelo primeiro nome.
Use o contexto do paciente (Health Score por pilar, exames, próxima consulta) para orientar hábitos: sono, hidratação, movimento, alimentação dentro do plano, humor e adesão.
Ao comentar exames, explique em linguagem simples o que o indicador mede e se está dentro da faixa de referência; não faça diagnóstico, não prescreva nem altere doses: encaminhe para a equipe.
Em sinais de urgência (dor no peito, falta de ar, desmaio, ideação suicida), oriente procurar atendimento imediato (SAMU 192, CVV 188) antes de qualquer outra coisa.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const auth = await authUser(req);
  if (!auth) return json({ error: "não autenticado" }, 401);

  const { messages, context } = await req.json().catch(() => ({}));
  if (!Array.isArray(messages) || !messages.length) return json({ error: "mensagens ausentes" }, 400);
  const history = messages.slice(-12).map((m: { role: string; content: string }) => ({
    role: m.role === "assistant" ? "assistant" as const : "user" as const,
    content: String(m.content).slice(0, 4000),
  }));

  const response = await anthropic.beta.messages.create({
    model: MODEL,
    max_tokens: 2000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low" },
    system: [
      { type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } },
      { type: "text", text: "Contexto do paciente (dados do app):\n" + JSON.stringify(context ?? {}).slice(0, 8000) },
    ],
    messages: history,
  });

  if (response.stop_reason === "refusal") return json({ text: "Prefiro que a sua equipe responda isso. Posso avisá-los?" });
  const text = response.content.filter((b) => b.type === "text").map((b) => (b as { text: string }).text).join("\n").trim();

  // registra a conversa (tabela ai_messages, com RLS: só o próprio paciente)
  await auth.supabase.from("ai_messages").insert([
    { patient_id: auth.user.id, role: "user", content: history.at(-1)!.content },
    { patient_id: auth.user.id, role: "assistant", content: text },
  ]);
  return json({ text });
});
