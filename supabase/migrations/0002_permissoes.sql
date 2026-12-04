-- Realure · permissões do app (Data API)
-- Projetos novos do Supabase não liberam as tabelas automaticamente para o app.
-- Aqui liberamos o mínimo; quem decide QUAIS linhas cada pessoa vê continua sendo o RLS (0001_init.sql).
--
-- Como aplicar: Supabase → SQL Editor → New query → colar este arquivo inteiro → Run.

begin;

grant usage on schema public to anon, authenticated;

-- Visitante (sem login): só o catálogo de exames
grant select on public.analytes to anon;

-- Usuário logado: pode tentar ler e gravar; o RLS filtra linha a linha
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Histórico imutável: consentimentos só recebem novos registros; a auditoria só é lida
revoke update, delete on public.consents from authenticated;
revoke insert, update, delete on public.audit_log from authenticated;

-- Funções que o app chama
revoke execute on function public.set_cpf(text), public.log_view(uuid, text) from public, anon;
grant execute on function public.set_cpf(text), public.log_view(uuid, text) to authenticated;
grant execute on function public.can_read_patient(uuid), public.has_consent(uuid, consent_type) to authenticated;

commit;
