# Adequação à LGPD (Lei 13.709/2018)

> Base técnica preparada pelo desenvolvimento. **Não substitui** a revisão do jurídico e do encarregado de dados (DPO) da clínica antes do uso com pacientes reais.

## Papéis
- **Controladora:** a clínica. **Operadores:** Supabase (hospedagem, região São Paulo) e Anthropic (IA do Light), sob contrato.
- **Encarregado (DPO):** a definir pela clínica e publicar no app.

## Bases legais
| Dado | Base |
|---|---|
| Cadastro (nome, e-mail, CPF, celular) | Execução de contrato (art. 7º, V) e obrigação legal (art. 7º, II) |
| Dados de saúde (sensíveis) | Consentimento específico e destacado (art. 11, I) + tutela da saúde por profissionais (art. 11, II, f) |
| Fotos do corpo | Consentimento específico para compartilhar com a equipe (`share_with_team`) |
| IA (Light) | Consentimento `ia`, com explicação de que não há diagnóstico automatizado |

## O que já está no app (0.2)
- Consentimento no cadastro, separado dos Termos, com versão e data (`consents`).
- Revogação a qualquer momento (Perfil e Privacidade); a equipe deixa de ver os dados na hora.
- Central de **Privacidade**: histórico de consentimentos, **quem acessou** os dados, cópia dos dados (portabilidade, JSON), correção, exclusão da conta.
- CPF validado e exibido mascarado; fotos reduzidas e sem metadados de localização (EXIF).
- Profissional vê só quem autorizou; cada visualização fica registrada para o paciente.

## Com o servidor (0.3, em uso)
- RLS por paciente, CPF cifrado (pgcrypto + Vault), buckets privados, auditoria de toda alteração e visualização.
- Verificação do registro profissional pela clínica antes de liberar a carteira.
- Contexto enviado à IA minimizado (sem CPF, contato ou arquivos além do laudo lido); provedor sem uso para treino.
- Retenção: hoje a exclusão da conta apaga tudo (fase de teste, sem prontuário). Quando houver prontuário no app:
  exclusão lógica + bloqueio do prontuário por 20 anos (Lei 13.787/2018); demais dados apagados.
- O service worker não guarda respostas do servidor no aparelho; a cópia local é só a da própria conta.
- Antes de pacientes reais: religar a confirmação de e-mail e configurar SMTP próprio.

## Pendências para a clínica
- Revisar Termos de Uso e Política de Privacidade (`src/screens/Termos.jsx` é minuta).
- Nomear o DPO e o canal de atendimento ao titular (prazo de resposta: 15 dias).
- Relatório de Impacto (RIPD) para dados de saúde e IA.
- Contratos de operador com Supabase e Anthropic; plano de resposta a incidentes (comunicar ANPD e titulares).
