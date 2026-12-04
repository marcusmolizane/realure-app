# Realure — app de acompanhamento

App web instalável (PWA) feito a partir do protótipo "App Realure". Funciona no celular como um app:
abre em tela cheia, tem ícone na tela inicial e funciona sem internet.

## Como instalar no celular

1. Abra o link do app no celular.
2. **iPhone (Safari):** toque em Compartilhar → **Adicionar à Tela de Início**.
   **Android (Chrome):** menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").
3. Abra pelo ícone **Realure**. Crie uma conta (paciente ou profissional de saúde) ou explore com dados de demonstração **como paciente** ou **como profissional**.

## O que esta versão faz

- **Contas reais no servidor** (Supabase, região São Paulo): cadastro, login e "esqueci minha senha". A conta abre igual
  em qualquer aparelho; laudos e fotos ficam em armazenamento privado.
- **Paciente:** Health Score, exames (envio de laudo, lançamento, evolução por indicador), fotos de antes e depois,
  perfil completo (CPF guardado cifrado), **Minha equipe** (adiciona o profissional pelo registro no conselho), Light,
  central de Privacidade (quem acessou, cópia dos dados, exclusão da conta).
- **Profissional:** carteira com os pacientes que o adicionaram à equipe e autorizaram o compartilhamento, alertas,
  ficha do paciente (cada abertura fica registrada para o paciente), anotações privadas, agenda.
- **Demonstração:** os botões "Como paciente" e "Como profissional" usam dados ilustrativos, só no aparelho.
- Histórico de versões em `CHANGELOG.md`.

## Verificar um profissional (clínica)

O profissional só vê pacientes depois que a clínica confere o registro no conselho. No Supabase, **SQL Editor**:

```sql
-- ver quem está esperando
select p.full_name, pr.council, pr.council_number, pr.council_uf, pr.specialty
from professionals pr join profiles p on p.id = pr.id where pr.verified_at is null;

-- liberar (troque pelo registro conferido)
update professionals set verified_at = now() where council = 'CRM' and council_number = '123456' and council_uf = 'SP';
```

## Limites desta versão (próximos passos)

- **Corpo, sono e treinos importados** ainda não têm fonte real: contas reais mostram só o que o paciente registra.
  Bioimpedância lançada pela clínica e anel/relógio vêm nas próximas versões.
- **Light** responde com regras locais; a leitura automática de laudos e a conversa com IA ligam quando as funções em
  `supabase/functions` forem publicadas (`VITE_AI_ENDPOINT`).
- **E-mails** (confirmação de conta e nova senha) usam o envio padrão do Supabase, limitado a poucos por hora. Antes de
  pacientes reais: configurar SMTP próprio e religar a confirmação de e-mail.
- **Lembretes** ainda não notificam; **WhatsApp** e **login com Google** ficam para depois.

## Documentação

- `docs/health-score.md` — como o Health Score é calculado.
- `docs/banco-de-dados.md` — modelo de dados e regras de acesso.
- `docs/LGPD.md` — adequação à LGPD e pendências da clínica.

## Desenvolvimento

```bash
npm install
npm run dev      # servidor local (abre também na rede local, para testar no celular)
npm run build    # gera a pasta dist/
```

Publicação: cada push na branch `main` publica no GitHub Pages pelo workflow `.github/workflows/deploy.yml`.

Estrutura: `src/screens/` (uma tela por arquivo), `src/components/ui.jsx` (navegação, ícones, interruptores, gráficos),
`src/store.jsx` (contas e dados salvos), `src/clinical.js` (exames e retrato do paciente), `src/healthScore.js`, `src/carteira.js`, `src/ai.js`, `src/data.js`, `public/` (manifesto, ícones, service worker).
