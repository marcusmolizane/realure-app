-- Realure · esquema inicial (Supabase / PostgreSQL, região São Paulo — sa-east-1)
-- Desenho detalhado em docs/banco-de-dados.md; adequação à LGPD em docs/LGPD.md.
--
-- Princípios
--   1. Todo dado de saúde pertence a um paciente (patient_id) e é protegido por RLS (Row Level Security).
--   2. O profissional só lê pacientes vinculados a ele (care_team) E com consentimento ativo.
--   3. Dados nunca são sobrescritos sem rastro: toda alteração vai para audit_log (antes/depois).
--   4. CPF é criptografado (pgcrypto) e só aparece mascarado; a chave fica no Supabase Vault.
--   5. Arquivos (laudos e fotos) ficam em buckets privados, numa pasta por paciente.
--
-- Como aplicar: Supabase → SQL Editor → New query → colar este arquivo inteiro → Run.
-- Roda numa transação única: se algo falhar, nada fica pela metade.

begin;

create extension if not exists pgcrypto with schema extensions;

-- ───────────────────────────── Tipos
create type user_role as enum ('paciente', 'profissional', 'admin');
create type consent_type as enum ('termos', 'dados_saude', 'ia', 'comunicacoes');
create type lab_source as enum ('clinica', 'manual', 'ia');
create type doc_status as enum ('pendente', 'lendo', 'lido', 'erro');
create type appt_status as enum ('agendada', 'confirmada', 'realizada', 'cancelada', 'faltou');

-- ───────────────────────────── Pessoas
-- Perfil 1:1 com auth.users (o login e a senha ficam no Supabase Auth, com hash bcrypt)
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role user_role not null default 'paciente',
  full_name text not null,
  birth_date date,
  cpf_encrypted bytea,                 -- pgp_sym_encrypt(cpf, chave do Vault)
  cpf_tail text,                       -- últimos 5 dígitos, só para exibir "•••.•••.247-25"
  phone text check (phone ~ '^\(\d{2}\) \d{4,5}-\d{4}$'),
  city text,
  occupation text,
  photo_path text,                     -- caminho no bucket privado "avatars"
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz               -- exclusão lógica enquanto corre o prazo legal
);

create table health_profiles (
  patient_id uuid primary key references profiles on delete cascade,
  height_m numeric(3,2) check (height_m between 0.5 and 2.5),
  blood_type text,
  allergies text,
  conditions text,
  insurance text,
  emergency_name text,
  emergency_relation text,
  emergency_phone text,
  updated_at timestamptz not null default now()
);

create table professionals (
  id uuid primary key references profiles on delete cascade,
  title text,                          -- Dr., Dra., Nutri.…
  council text not null,               -- CRM, CRN, CRP, CREF…
  council_number text not null,
  council_uf char(2) not null,
  specialty text,
  verified_at timestamptz,             -- conferido pela clínica; sem isso, não vê pacientes
  unique (council, council_number, council_uf)
);

-- Vínculo paciente ↔ profissional (a "carteira")
create table care_team (
  patient_id uuid references profiles on delete cascade,
  professional_id uuid references professionals on delete cascade,
  role_label text,                     -- médico responsável, nutricionista…
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  primary key (patient_id, professional_id)
);

-- Consentimentos: só se acrescenta (histórico completo, LGPD art. 8º §2º — ônus da prova)
create table consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles on delete cascade,
  type consent_type not null,
  version text not null,               -- versão do texto aceito (ex.: 2026-12-v1)
  granted boolean not null,
  at timestamptz not null default now(),
  ip inet,
  user_agent text
);
create index on consents (user_id, type, at desc);

-- ───────────────────────────── Dados de saúde
create table measurements (            -- bioimpedância, peso, medidas
  id bigint generated always as identity primary key,
  patient_id uuid not null references profiles on delete cascade,
  measured_at date not null,
  kind text not null,                  -- peso, gordura_pct, massa_magra, cintura, quadril, visceral…
  value numeric not null,
  unit text not null,
  source text not null default 'clinica',
  created_by uuid references profiles,
  created_at timestamptz not null default now()
);
create index on measurements (patient_id, kind, measured_at);

create table analytes (                -- catálogo de indicadores (espelha src/clinical.js)
  id text primary key,                 -- hb, ldl, vitd…
  name text not null,
  grp text not null,
  unit text not null,
  ref_min numeric,
  ref_max numeric,
  ref_text text
);

create table exam_documents (          -- laudos enviados (PDF/imagem)
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references profiles on delete cascade,
  storage_path text not null,          -- bucket privado "exams": {patient_id}/{id}.pdf
  mime_type text not null,
  size_bytes int,
  status doc_status not null default 'pendente',
  collected_at date,
  lab_name text,
  ai_model text,                       -- modelo que leu o laudo (rastreabilidade)
  uploaded_by uuid references profiles,
  created_at timestamptz not null default now()
);

create table lab_results (
  id bigint generated always as identity primary key,
  patient_id uuid not null references profiles on delete cascade,
  analyte_id text not null references analytes,
  value numeric not null,
  unit text not null,
  collected_at date not null,
  source lab_source not null,
  document_id uuid references exam_documents on delete set null,
  confirmed_by uuid references profiles,   -- quem conferiu a leitura da IA
  created_at timestamptz not null default now()
);
create index on lab_results (patient_id, analyte_id, collected_at);

create table body_photos (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references profiles on delete cascade,
  storage_path text not null,          -- bucket privado "body-photos"
  pose text not null check (pose in ('frente', 'lado', 'costas')),
  taken_at date not null,
  share_with_team boolean not null default false,   -- foto do corpo: consentimento à parte
  created_at timestamptz not null default now()
);

create table medications (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references profiles on delete cascade,
  name text not null,
  dose text,
  schedule text,                       -- ex.: 20:00 diário; semanal seg 08:30
  where_taken text default 'casa',
  prescribed_by uuid references professionals,
  start_date date, end_date date,
  active boolean not null default true
);
create table medication_doses (
  id bigint generated always as identity primary key,
  medication_id uuid not null references medications on delete cascade,
  patient_id uuid not null references profiles on delete cascade,
  scheduled_at timestamptz not null,
  taken_at timestamptz,
  status text not null default 'pendente' check (status in ('pendente', 'tomada', 'esquecida', 'aplicada'))
);
create index on medication_doses (patient_id, scheduled_at);

-- Registros diários feitos pelo paciente
create table daily_logs (
  patient_id uuid not null references profiles on delete cascade,
  day date not null,
  water_ml int check (water_ml between 0 and 15000),
  mood smallint check (mood between 1 and 5),
  sleep_hours numeric(4,2),
  sleep_score smallint,
  steps int,
  updated_at timestamptz not null default now(),
  primary key (patient_id, day)
);
create table workouts (
  id bigint generated always as identity primary key,
  patient_id uuid not null references profiles on delete cascade,
  done_at timestamptz not null,
  type text not null,
  minutes int not null check (minutes between 1 and 600),
  kcal int,
  source text not null default 'manual'   -- manual, apple_health, google_fit, anel
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references profiles on delete cascade,
  professional_id uuid references professionals,
  starts_at timestamptz not null,
  title text not null,
  mode text not null default 'Presencial',
  status appt_status not null default 'agendada',
  channel text not null default 'app',    -- app, whatsapp, recepção
  created_at timestamptz not null default now()
);
create index on appointments (professional_id, starts_at);

-- Health Score: um registro por dia (histórico e auditoria do cálculo)
create table health_scores (
  patient_id uuid not null references profiles on delete cascade,
  day date not null,
  score smallint not null check (score between 0 and 100),
  coverage smallint not null,
  pillars jsonb not null,                 -- [{id, score, weight, detail}]
  method_version text not null default '1',
  primary key (patient_id, day)
);

create table clinical_notes (            -- anotações privadas da equipe (paciente não vê)
  id bigint generated always as identity primary key,
  patient_id uuid not null references profiles on delete cascade,
  author_id uuid not null references professionals,
  body text not null,
  created_at timestamptz not null default now()
);

create table ai_messages (               -- conversa com o Light
  id bigint generated always as identity primary key,
  patient_id uuid not null references profiles on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- ───────────────────────────── Auditoria (LGPD art. 37: registro das operações)
create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,                          -- auth.uid() de quem fez
  patient_id uuid,                        -- de quem é o dado
  table_name text not null,
  row_id text,
  action text not null,                   -- INSERT, UPDATE, DELETE, VIEW, EXPORT
  old_data jsonb,
  new_data jsonb
);
create index on audit_log (patient_id, at desc);

create or replace function audit_trigger() returns trigger language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  pid := coalesce((to_jsonb(new) ->> 'patient_id')::uuid, (to_jsonb(old) ->> 'patient_id')::uuid,
                  case when tg_table_name = 'profiles' then coalesce(to_jsonb(new) ->> 'id', to_jsonb(old) ->> 'id')::uuid end);
  insert into audit_log (actor_id, patient_id, table_name, row_id, action, old_data, new_data)
  values (auth.uid(), pid, tg_table_name, coalesce(to_jsonb(new) ->> 'id', to_jsonb(old) ->> 'id'), tg_op,
          case when tg_op <> 'INSERT' then to_jsonb(old) - 'cpf_encrypted' end,
          case when tg_op <> 'DELETE' then to_jsonb(new) - 'cpf_encrypted' end);
  return coalesce(new, old);
end $$;

do $$ declare t text; begin
  foreach t in array array['profiles','health_profiles','care_team','consents','measurements','exam_documents','lab_results',
                           'body_photos','medications','medication_doses','daily_logs','workouts','appointments','clinical_notes'] loop
    execute format('create trigger audit_%1$s after insert or update or delete on %1$s for each row execute function audit_trigger()', t);
  end loop;
end $$;

-- Registro de visualização: o app chama ao abrir a ficha de um paciente
create or replace function log_view(p_patient uuid, what text) returns void language sql security definer set search_path = public as $$
  insert into audit_log (actor_id, patient_id, table_name, action, new_data)
  values (auth.uid(), p_patient, 'ficha', 'VIEW', jsonb_build_object('what', what));
$$;

-- ───────────────────────────── CPF criptografado
create or replace function set_cpf(p_cpf text) returns void language plpgsql security definer set search_path = public, vault, extensions as $$
declare k text;
begin
  select decrypted_secret into k from vault.decrypted_secrets where name = 'cpf_key';
  update profiles set cpf_encrypted = pgp_sym_encrypt(regexp_replace(p_cpf, '\D', '', 'g'), k),
                      cpf_tail = right(regexp_replace(p_cpf, '\D', '', 'g'), 5)
  where id = auth.uid();
end $$;

-- ───────────────────────────── Regras de acesso (RLS)
create or replace function has_consent(p_user uuid, p_type consent_type) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select granted from consents where user_id = p_user and type = p_type order by at desc limit 1), false);
$$;

-- O usuário logado pode ver os dados de saúde deste paciente?
create or replace function can_read_patient(p_patient uuid) returns boolean language sql stable security definer set search_path = public as $$
  select p_patient = auth.uid()
      or (has_consent(p_patient, 'dados_saude') and exists (
            select 1 from care_team ct join professionals pr on pr.id = ct.professional_id
            where ct.patient_id = p_patient and ct.professional_id = auth.uid()
              and ct.ended_at is null and pr.verified_at is not null));
$$;

alter table profiles enable row level security;
create policy "ver perfil" on profiles for select using (can_read_patient(id) or id = auth.uid());
create policy "editar o próprio perfil" on profiles for update using (id = auth.uid());

alter table professionals enable row level security;
create policy "profissionais visíveis a autenticados" on professionals for select using (auth.uid() is not null);
create policy "editar o próprio registro" on professionals for update using (id = auth.uid());

alter table care_team enable row level security;
create policy "ver vínculos próprios" on care_team for select using (patient_id = auth.uid() or professional_id = auth.uid());

alter table consents enable row level security;
create policy "ver os próprios consentimentos" on consents for select using (user_id = auth.uid());
create policy "registrar consentimento" on consents for insert with check (user_id = auth.uid());
-- sem update/delete: o histórico é imutável

-- Tabelas do paciente: leitura por quem pode; escrita pelo próprio paciente
do $$ declare t text; begin
  foreach t in array array['health_profiles','measurements','exam_documents','lab_results','medications','medication_doses',
                           'daily_logs','workouts','appointments','health_scores','ai_messages'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "ler" on %I for select using (can_read_patient(patient_id))', t);
    execute format('create policy "paciente grava" on %I for insert with check (patient_id = auth.uid())', t);
    execute format('create policy "paciente altera" on %I for update using (patient_id = auth.uid())', t);
    execute format('create policy "paciente apaga" on %I for delete using (patient_id = auth.uid())', t);
  end loop;
end $$;
-- A equipe também lança medições, exames da clínica, prescrições e consultas
create policy "equipe grava" on measurements for insert with check (can_read_patient(patient_id));
create policy "equipe grava" on lab_results for insert with check (can_read_patient(patient_id));
create policy "equipe grava" on medications for insert with check (can_read_patient(patient_id));
create policy "equipe grava" on appointments for insert with check (can_read_patient(patient_id));

-- Fotos do corpo: a equipe só vê as que o paciente marcou para compartilhar
alter table body_photos enable row level security;
create policy "ver fotos" on body_photos for select using (patient_id = auth.uid() or (share_with_team and can_read_patient(patient_id)));
create policy "paciente gerencia fotos" on body_photos for all using (patient_id = auth.uid()) with check (patient_id = auth.uid());

-- Anotações clínicas: só a equipe do paciente
alter table clinical_notes enable row level security;
create policy "equipe lê" on clinical_notes for select using (patient_id <> auth.uid() and can_read_patient(patient_id));
create policy "equipe escreve" on clinical_notes for insert with check (author_id = auth.uid() and can_read_patient(patient_id));

alter table audit_log enable row level security;
create policy "paciente vê quem acessou" on audit_log for select using (patient_id = auth.uid());

alter table analytes enable row level security;
create policy "catálogo público" on analytes for select using (true);

-- ───────────────────────────── Armazenamento (buckets privados, pasta = id do paciente)
insert into storage.buckets (id, name, public) values ('exams', 'exams', false), ('body-photos', 'body-photos', false), ('avatars', 'avatars', false)
on conflict do nothing;

create policy "arquivos: dono" on storage.objects for all
  using (bucket_id in ('exams','body-photos','avatars') and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id in ('exams','body-photos','avatars') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "laudos: equipe lê" on storage.objects for select
  using (bucket_id = 'exams' and can_read_patient(((storage.foldername(name))[1])::uuid));

-- ───────────────────────────── Catálogo inicial
insert into analytes (id, name, grp, unit, ref_min, ref_max, ref_text) values
  ('hb','Hemoglobina','Hemograma','g/dL',12,15.5,'12,0–15,5'), ('ht','Hematócrito','Hemograma','%',36,46,'36–46'),
  ('leuco','Leucócitos','Hemograma','/mm³',4000,11000,'4.000–11.000'), ('plaq','Plaquetas','Hemograma','mil/mm³',150,450,'150–450 mil'),
  ('glic','Glicemia de jejum','Metabolismo','mg/dL',70,99,'70–99'), ('hba1c','Hemoglobina glicada','Metabolismo','%',4,5.69,'até 5,6'),
  ('insul','Insulina de jejum','Metabolismo','µUI/mL',2.6,24.9,'2,6–24,9'), ('ct','Colesterol total','Lipídios','mg/dL',0,189,'abaixo de 190'),
  ('hdl','Colesterol HDL','Lipídios','mg/dL',40,200,'acima de 40'), ('ldl','Colesterol LDL','Lipídios','mg/dL',0,129,'abaixo de 130'),
  ('tg','Triglicerídeos','Lipídios','mg/dL',0,149,'abaixo de 150'), ('tsh','TSH','Hormônios e vitaminas','µUI/mL',0.4,4,'0,4–4,0'),
  ('vitd','Vitamina D (25-OH)','Hormônios e vitaminas','ng/mL',30,100,'30–100'), ('b12','Vitamina B12','Hormônios e vitaminas','pg/mL',200,900,'200–900'),
  ('ferr','Ferritina','Hormônios e vitaminas','ng/mL',15,150,'15–150'), ('pcr','PCR ultrassensível','Inflamação','mg/L',0,3,'abaixo de 3');

-- ───────────────────────────── Cadastro: cria o perfil quando alguém se registra no Supabase Auth
-- O app envia nome, papel, registro profissional e consentimentos em options.data do signUp.
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
        pro boolean := (m ->> 'role') = 'profissional';
        v text := coalesce(m ->> 'consent_version', 'desconhecida');
begin
  insert into profiles (id, role, full_name)
  values (new.id, case when pro then 'profissional'::user_role else 'paciente'::user_role end,
          coalesce(nullif(trim(m ->> 'full_name'), ''), split_part(new.email, '@', 1)));
  if pro then
    insert into professionals (id, title, council, council_number, council_uf, specialty)
    values (new.id, nullif(m ->> 'title', ''), coalesce(m ->> 'council', 'Outro'), coalesce(nullif(m ->> 'council_number', ''), new.id::text),
            coalesce(nullif(m ->> 'council_uf', ''), 'SP'), nullif(m ->> 'specialty', ''));
  end if;
  insert into consents (user_id, type, version, granted) values (new.id, 'termos', v, true);
  if m ? 'consent_dados_saude' then
    insert into consents (user_id, type, version, granted) values (new.id, 'dados_saude', v, (m ->> 'consent_dados_saude')::boolean);
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- ───────────────────────────── Chave do CPF no Vault (gerada aqui, nunca sai do banco)
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'cpf_key') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'cpf_key', 'Chave de criptografia do CPF');
  end if;
end $$;

commit;
