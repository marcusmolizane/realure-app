# Realure — app da paciente

App web instalável (PWA) feito a partir do protótipo "App Realure". Funciona no celular como um app:
abre em tela cheia, tem ícone na tela inicial e funciona sem internet.

## Como instalar no celular

1. Abra o link do app no celular.
2. **iPhone (Safari):** toque em Compartilhar → **Adicionar à Tela de Início**.
   **Android (Chrome):** menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").
3. Abra pelo ícone **Realure**. Crie uma conta ou toque em **Explorar com a conta de demonstração**.

## O que esta versão de teste faz

- As 15 telas do protótipo, navegáveis pela barra inferior, mais uma tela de entrada com cadastro e login.
- Salvam de verdade, no aparelho: água do dia, humor, medicação tomada, treinos registrados e checklist do treino,
  consultas agendadas (e canceladas), publicações e curtidas na comunidade, grupos e encontros, aparelhos conectados,
  preferências, edição do cadastro e conversa com o Light.
- O que vira do dia anterior (água, humor, medicação de hoje) recomeça sozinho a cada dia.

## Limites desta versão (próximos passos)

- **Login e dados ficam só no aparelho** (localStorage). Não há servidor: outra pessoa ou outro celular não veem seus dados,
  e limpar os dados do navegador apaga a conta. A versão real precisa de backend com login (ex.: Supabase) e cuidados de LGPD.
- **Dados clínicos são ilustrativos** (paciente fictícia Ana Beatriz): exames, bioimpedância, sono, plano e equipe.
- **Light** responde com respostas prontas e alguns dados do dia; ainda não usa IA.
- **Anel e relógio** são conexões simuladas. Ler Apple Saúde / Health Connect exige o app nativo nas lojas.
- **Lembretes** (água, medicação, consultas) são só preferências: notificações reais ficam para a próxima etapa.

## Desenvolvimento

```bash
npm install
npm run dev      # servidor local (abre também na rede local, para testar no celular)
npm run build    # gera a pasta dist/
```

Publicação: cada push na branch `main` publica no GitHub Pages pelo workflow `.github/workflows/deploy.yml`.

Estrutura: `src/screens/` (uma tela por arquivo), `src/components/ui.jsx` (navegação, ícones, interruptores, gráficos),
`src/store.jsx` (contas e dados salvos), `src/data.js` (dados ilustrativos compartilhados), `public/` (manifesto, ícones, service worker).
