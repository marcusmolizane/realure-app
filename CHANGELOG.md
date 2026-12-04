# Histórico de versões

## 0.3.0 — 04/12/2026
O app passa a usar o servidor (Supabase, São Paulo).
- **Contas reais**: cadastro e login no servidor, "esqueci minha senha" e criação de nova senha pelo link.
  As contas de teste criadas na 0.2 continuam entrando neste aparelho.
- **Dados na conta**: água, humor, medicação, treinos, agenda, exames, fotos e conversa com o Light são salvos no servidor,
  com cópia no aparelho. Entrou em outro celular, está tudo lá.
- **Laudos, fotos do corpo e foto de perfil** em armazenamento privado (pasta por paciente).
- **Perfil** gravado no servidor; o CPF é cifrado no banco e o aparelho guarda só o final.
- **Minha equipe**: o paciente busca o profissional pelo registro no conselho e o adiciona ou remove.
- **Carteira real**: o profissional vê só quem o adicionou e autorizou o compartilhamento, depois que a clínica confere o registro.
  Cada abertura da ficha fica registrada e aparece para o paciente em Privacidade.
- **Exclusão de conta** apaga a conta, os dados e os arquivos no servidor.
- **Dados ilustrativos só na demonstração**: contas reais mostram só o que foi registrado (score, exames, corpo, sono, treinos, Light).
- O app não guarda mais respostas do servidor no cache do aparelho.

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
