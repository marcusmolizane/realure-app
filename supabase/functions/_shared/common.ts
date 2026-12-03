// Utilitários das Edge Functions: CORS, autenticação do usuário e cliente do Claude.
// A chave ANTHROPIC_API_KEY fica só nos segredos do Supabase (supabase secrets set), nunca no app.
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

export const MODEL = "claude-opus-5-5";
export const anthropic = new Anthropic(); // lê ANTHROPIC_API_KEY do ambiente

const ORIGIN = Deno.env.get("APP_ORIGIN") ?? "https://marcusmolizane.github.io";
export const cors = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

/* Cliente do Supabase agindo COMO o usuário (RLS vale normalmente) + o usuário autenticado */
export async function authUser(req: Request) {
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { supabase, user: data.user };
}
