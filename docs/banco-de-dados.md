# Banco de dados

Supabase (PostgreSQL) na região **São Paulo (sa-east-1)**, para os dados ficarem no Brasil. Esquema completo e comentado em `supabase/migrations/0001_init.sql`.

## Visão geral

```
auth.users ─1:1─ profiles ─1:1─ health_profiles (altura, sangue, alergias, contato de emergência)
                    │
                    ├─ professionals (conselho, número, UF, verificado pela clínica)
                    │        └─ care_team ── vínculo paciente ↔ profissional ("carteira")
                    ├─ consents (histórico imutável de aceites e revogações)
                    │
                    ├─ measurements (peso, gordura, medidas)      ├─ daily_logs (água, humor, sono, passos)
                    ├─ exam_documents ─< lab_results ── analytes ├─ workouts
                    ├─ body_photos                                ├─ medications ─< medication_doses
                    ├─ appointments                               ├─ health_scores (1 por dia)
                    ├─ clinical_notes (só equipe)                 └─ ai_messages (conversa com o Light)
                    │
audit_log ◄── gatilho em todas as tabelas (quem, quando, antes/depois) + visualizações (log_view)
storage: buckets privados exams/, body-photos/, avatars/ — uma pasta por paciente
```

## Regras de acesso (RLS)

| Quem | Pode |
|---|---|
| Paciente | Ler e alterar tudo que é dele; ver quem acessou (`audit_log`) |
| Profissional | Ler pacientes **vinculados** (`care_team`), com registro **verificado** e **consentimento ativo**; lançar medições, exames, prescrições, consultas e anotações |
| Profissional fora da equipe | Nada |
| Fotos do corpo | Equipe só vê as que o paciente marcou para compartilhar |
| Anotações clínicas | Só a equipe; o paciente não vê |

Testado num PostgreSQL 16: equipe vinculada vê, profissional de fora não vê, revogação corta o acesso imediatamente, CPF é cifrado e decifrável só com a chave do Vault, toda operação gera auditoria.

## Fluxo de um exame

1. Paciente envia o PDF/foto → `storage/exams/{paciente}/{id}` + linha em `exam_documents` (`pendente`).
2. App chama a função `ler-exame` → Claude lê o laudo e devolve os valores estruturados (nada é gravado ainda).
3. Paciente confere → app grava em `lab_results` com `source = 'ia'` e `document_id`; documento vira `lido`.
4. Gráficos de evolução, Health Score e carteira do profissional passam a usar os novos valores.

## Da versão de teste para o banco (0.3)

Hoje os dados ficam no aparelho (`localStorage` + `IndexedDB`) com o mesmo formato lógico. A migração troca a camada `src/store.jsx` por chamadas ao Supabase sem mudar as telas.
