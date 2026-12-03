# Histórico de versões

## 0.2.0 — 03/12/2026
Dois tipos de acesso, Health Score, exames com evolução e base para LGPD.
- **Logo** com os sete círculos iguais, em oliva, em todo o app.
- **Acesso do profissional de saúde**: cadastro com conselho, número, UF, especialidade e tratamento (Dr., Dra., Nutri.…);
  carteira de pacientes com busca, filtros, score, alertas (exames fora da faixa, adesão baixa, humor, sem registros, sem retorno),
  ficha do paciente (score por pilar, exames com gráfico, rotina, humor, anotações privadas) e agenda de atendimentos.
- **Health Score** no Início e em tela própria: 7 pilares com pesos, cobertura de dados, evolução mensal e onde focar.
- **Exames**: envio de PDF ou foto do laudo, lançamento de resultados, gráfico de evolução por indicador, status na/fora da faixa.
- **Fotos do corpo** (frente, lado, costas) com comparação antes e depois.
- **Perfil**: foto, data de nascimento com validação, CPF (validado e mascarado), celular com DDD, dados de saúde editáveis.
- **Saúde** com abas Corpo, Exames, Sono, Hidratação e Exercícios.
- **Light** comenta exames e Health Score com os dados do paciente; pronto para IA real (leitura de laudos e conversa).
- **LGPD**: consentimento no cadastro, central de Privacidade (consentimentos, quem acessou, cópia dos dados, exclusão), Termos (minuta).
- **Banco de dados** desenhado (Supabase, região São Paulo) com regras de acesso por paciente, CPF cifrado e auditoria;
  funções de servidor para o Light. Ainda não ligados: entram na 0.3.

## 0.1.0 — 03/12/2026
Primeira versão de teste, publicada no GitHub Pages.
- As 15 telas do protótipo, com a navegação inferior e o botão do Light.
- Tela de entrada com cadastro e login local, mais a conta de demonstração.
- Registros salvos no aparelho: água, humor, medicação, treinos, consultas, comunidade, preferências e cadastro.
- Instalável no celular (PWA), funciona sem internet.
- Ícone: flor em oliva com sete círculos iguais.
