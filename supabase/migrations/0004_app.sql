-- Realure · 0.3: dados do app no servidor, equipe do paciente e exclusão de conta
--
-- 1. app_state: o estado de cada tela (água, humor, treinos, agenda, exames lançados, conversa…) por usuário,
--    para a conta abrir igual em qualquer aparelho. A equipe lê só as chaves clínicas, e só com consentimento.
-- 2. Equipe: o próprio paciente adiciona (ou remove) o profissional pelo registro no conselho.
-- 3. lab_results ganha client_id para espelhar os resultados lançados no app sem duplicar.
-- 4. delete_my_account(): o titular apaga a própria conta e tudo o que é dele (LGPD art. 18, VI).
--
-- Como aplicar: Supabase → SQL Editor → New query → colar este arquivo inteiro → Run.

begin;

-- 1. Estado do app
create table if not exists public.app_state (
  user_id uuid not null references public.profiles on delete cascade,
  key text not null check (key ~ '^[a-zA-Z]{1,40}$'),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.app_state enable row level security;
create policy "dono gerencia" on public.app_state for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Equipe: só o que é clínico (nada de conversa com o Light, comunidade ou preferências)
create policy "equipe lê dados clínicos" on public.app_state for select using (
  key in ('water', 'mood', 'medsToday', 'labs', 'exercicios', 'agenda', 'bodyPhotos', 'scoreLog')
  and user_id <> auth.uid() and public.can_read_patient(user_id));
grant select, insert, update, delete on public.app_state to authenticated;
create trigger audit_app_state after insert or update or delete on public.app_state for each row execute function public.audit_trigger();

-- O gatilho de auditoria procura patient_id; em app_state a coluna é user_id
create or replace function public.audit_trigger() returns trigger language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  pid := coalesce((to_jsonb(new) ->> 'patient_id')::uuid, (to_jsonb(old) ->> 'patient_id')::uuid,
                  (to_jsonb(new) ->> 'user_id')::uuid, (to_jsonb(old) ->> 'user_id')::uuid,
                  case when tg_table_name = 'profiles' then coalesce(to_jsonb(new) ->> 'id', to_jsonb(old) ->> 'id')::uuid end);
  insert into audit_log (actor_id, patient_id, table_name, row_id, action, old_data, new_data)
  values (auth.uid(), pid, tg_table_name, coalesce(to_jsonb(new) ->> 'id', to_jsonb(old) ->> 'id', to_jsonb(new) ->> 'key', to_jsonb(old) ->> 'key'), tg_op,
          case when tg_op <> 'INSERT' then to_jsonb(old) - 'cpf_encrypted' - 'data' end,
          case when tg_op <> 'DELETE' then to_jsonb(new) - 'cpf_encrypted' - 'data' end);
  return coalesce(new, old);
end $$;

-- 2. Equipe montada pelo paciente
create policy "paciente adiciona profissional" on public.care_team for insert with check (patient_id = auth.uid());
create policy "paciente encerra vínculo" on public.care_team for update using (patient_id = auth.uid()) with check (patient_id = auth.uid());
create policy "paciente remove vínculo" on public.care_team for delete using (patient_id = auth.uid());
grant select, insert, update, delete on public.care_team to authenticated;

-- Busca de profissional pelo registro (devolve só nome e especialidade)
create or replace function public.find_professional(p_council text, p_number text, p_uf text)
returns table (id uuid, name text, title text, specialty text, verified boolean)
language sql stable security definer set search_path = public as $$
  select pr.id, p.full_name, pr.title, pr.specialty, pr.verified_at is not null
  from professionals pr join profiles p on p.id = pr.id
  where pr.council = p_council and pr.council_number = p_number and pr.council_uf = upper(p_uf) and p.deleted_at is null;
$$;

-- Equipe do paciente, com nomes (para a tela "Minha equipe")
create or replace function public.my_team()
returns table (professional_id uuid, name text, title text, specialty text, council text, verified boolean, started_at timestamptz)
language sql stable security definer set search_path = public as $$
  select ct.professional_id, p.full_name, pr.title, pr.specialty, pr.council || ' ' || pr.council_number || '/' || pr.council_uf,
         pr.verified_at is not null, ct.started_at
  from care_team ct join professionals pr on pr.id = ct.professional_id join profiles p on p.id = pr.id
  where ct.patient_id = auth.uid() and ct.ended_at is null;
$$;

-- Quem acessou meus dados (auditoria com nome de quem acessou)
create or replace function public.my_access_log()
returns table (at timestamptz, who text, council text, action text, table_name text)
language sql stable security definer set search_path = public as $$
  select a.at, p.full_name, pr.council || ' ' || pr.council_number || '/' || pr.council_uf, a.action, a.table_name
  from audit_log a join profiles p on p.id = a.actor_id left join professionals pr on pr.id = a.actor_id
  where a.patient_id = auth.uid() and a.actor_id <> auth.uid()
  order by a.at desc limit 100;
$$;

-- 3. Resultados lançados no app
alter table public.lab_results add column if not exists client_id text;
create unique index if not exists lab_results_client on public.lab_results (patient_id, client_id);

-- 4. Exclusão da própria conta (fase de teste: apaga de fato; com prontuário, passa a bloqueio legal)
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'não autenticado'; end if;
  insert into audit_log (actor_id, patient_id, table_name, action) values (me, me, 'conta', 'DELETE_ACCOUNT');
  delete from auth.users where id = me;   -- profiles e todos os dados caem em cascata
end $$;

revoke execute on function public.find_professional(text, text, text), public.my_team(), public.my_access_log(), public.delete_my_account() from public, anon;
grant execute on function public.find_professional(text, text, text), public.my_team(), public.my_access_log(), public.delete_my_account() to authenticated;

commit;
