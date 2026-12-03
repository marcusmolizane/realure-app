# Realure — app de acompanhamento

App web instalável (PWA) feito a partir do protótipo "App Realure". Funciona no celular como um app:
abre em tela cheia, tem ícone na tela inicial e funciona sem internet.

## Como instalar no celular

1. Abra o link do app no celular.
2. **iPhone (Safari):** toque em Compartilhar → **Adicionar à Tela de Início**.
   **Android (Chrome):** menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").
3. Abra pelo ícone **Realure**. Crie uma conta (paciente ou profissional de saúde) ou explore com dados de demonstração **como paciente** ou **como profissional**.

## O que esta versão de teste faz

- **Paciente:** Health Score, as telas do protótipo, exames (envio de laudo, lançamento, evolução por indicador), fotos de antes e depois,
  perfil completo com foto, Light, central de Privacidade.
- **Profissional:** carteira de pacientes com alertas, ficha do paciente, anotações privadas, agenda.
- Histórico de versões em `CHANGELOG.md`.

## Limites desta versão (próximos passos)

- **Dados ficam só no aparelho** (localStorage e IndexedDB). A carteira do profissional mostra as contas de paciente criadas
  no mesmo aparelho, mais pacientes fictícios na demonstração. O servidor (0.3) já está desenhado em `supabase/`.
- **Dados clínicos de base são ilustrativos** (bioimpedância, sono e a primeira leva de exames).
- **Light** responde com regras locais; a leitura automática de laudos e a conversa com IA ligam quando houver servidor
  (`VITE_AI_ENDPOINT` apontando para as funções em `supabase/functions`).
- **Anel e relógio** são simulados; **lembretes** ainda não notificam; **WhatsApp** fica para depois.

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
