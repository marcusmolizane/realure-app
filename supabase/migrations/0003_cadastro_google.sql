-- Realure · cadastro com Google e travas de papel/verificação
--
-- 1. Segurança: o usuário NÃO pode mudar o próprio papel (paciente/profissional) nem marcar o próprio
--    registro profissional como verificado. Só edita campos pessoais; verificação é da clínica.
-- 2. Cadastro com Google: a pessoa entra sem passar pela tela de consentimento. O perfil nasce
--    "incompleto" (onboarded_at nulo) e o app mostra a tela de boas-vindas, que chama complete_signup()
--    uma única vez para definir o papel e registrar os consentimentos.
--
-- Como aplicar: Supabase → SQL Editor → New query → colar este arquivo inteiro → Run.

begin;

alter table public.profiles add column if not exists onboarded_at timestamptz;
update public.profiles set onboarded_at = created_at where onboarded_at is null;

-- 1. Edição só dos campos pessoais
revoke update on public.profiles from authenticated;
grant update (full_name, birth_date, phone, city, occupation, photo_path, updated_at) on public.profiles to authenticated;
revoke update on public.professionals from authenticated;
grant update (title, specialty) on public.professionals to authenticated;

-- 2. Novo usuário: e-mail/senha (o app envia papel e consentimentos) ou Google (completa depois)
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
        complete boolean := m ? 'consent_version';            -- cadastro pelo formulário do app
        pro boolean := complete and (m ->> 'role') = 'profissional';
        v text := m ->> 'consent_version';
begin
  insert into profiles (id, role, full_name, onboarded_at)
  values (new.id, case when pro then 'profissional'::user_role else 'paciente'::user_role end,
          coalesce(nullif(trim(m ->> 'full_name'), ''), nullif(trim(m ->> 'name'), ''), split_part(new.email, '@', 1)),
          case when complete then now() end);
  if pro then
    insert into professionals (id, title, council, council_number, council_uf, specialty)
    values (new.id, nullif(m ->> 'title', ''), coalesce(m ->> 'council', 'Outro'), coalesce(nullif(m ->> 'council_number', ''), new.id::text),
            coalesce(nullif(m ->> 'council_uf', ''), 'SP'), nullif(m ->> 'specialty', ''));
  end if;
  if complete then
    insert into consents (user_id, type, version, granted) values (new.id, 'termos', v, true);
    if m ? 'consent_dados_saude' then
      insert into consents (user_id, type, version, granted) values (new.id, 'dados_saude', v, (m ->> 'consent_dados_saude')::boolean);
    end if;
  end if;
  return new;
end $$;

-- Tela de boas-vindas (primeiro acesso pelo Google): roda uma vez só
create or replace function public.complete_signup(
  p_role user_role, p_consent_version text, p_dados_saude boolean,
  p_title text default null, p_council text default null, p_number text default null, p_uf text default null, p_specialty text default null
) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  if p_role not in ('paciente', 'profissional') then raise exception 'papel inválido'; end if;
  if not exists (select 1 from profiles where id = auth.uid() and onboarded_at is null) then
    raise exception 'cadastro já concluído';
  end if;
  if p_role = 'profissional' and (coalesce(p_council, '') = '' or coalesce(p_number, '') !~ '^\d{3,8}$' or coalesce(p_uf, '') = '') then
    raise exception 'registro profissional incompleto';
  end if;
  update profiles set role = p_role, onboarded_at = now() where id = auth.uid();
  if p_role = 'profissional' then
    insert into professionals (id, title, council, council_number, council_uf, specialty)
    values (auth.uid(), nullif(p_title, ''), p_council, p_number, p_uf, nullif(p_specialty, ''));
  end if;
  insert into consents (user_id, type, version, granted) values (auth.uid(), 'termos', p_consent_version, true);
  if p_role = 'paciente' then
    insert into consents (user_id, type, version, granted) values (auth.uid(), 'dados_saude', p_consent_version, p_dados_saude);
  end if;
end $$;

revoke execute on function public.complete_signup(user_role, text, boolean, text, text, text, text, text) from public, anon;
grant execute on function public.complete_signup(user_role, text, boolean, text, text, text, text, text) to authenticated;

commit;
