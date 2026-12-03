# Realure Health Score

Um número de 0 a 100 que resume o bem-estar do paciente a partir de tudo o que o app coleta. É um indicador de **acompanhamento**, não um diagnóstico. Código: `src/healthScore.js` (a mesma função roda no app e, a partir da 0.3, no servidor, gravando em `health_scores`).

## Pilares e pesos

| Pilar | Peso | Como a nota (0–100) é calculada | Fonte |
|---|---|---|---|
| Corpo | 25 | Média de: gordura corporal (100 na meta ou abaixo, −6 por ponto percentual acima) e cintura (100 até 80 cm, cai linearmente até 20 em 102 cm) | Bioimpedância e medidas |
| Exames | 20 | Média dos indicadores mais recentes: 100 se dentro da faixa de referência, 40 se fora | Laudos lidos / lançados |
| Sono | 15 | Média de: horas (30 com 5 h, 100 com 7 h ou mais) e pontuação do anel/relógio | Anel, relógio ou registro |
| Movimento | 15 | 60% minutos na semana (meta OMS: 150) + 40% treinos (meta do plano: 3) | Treinos e passos |
| Hidratação | 10 | Média dos últimos 7 dias de min(água ÷ meta, 1) | Registro de água |
| Mente | 10 | Humor médio da semana, de 1 (exausta) a 5 (ótima), levado para 0–100 | Registro de humor |
| Adesão | 5 | Doses tomadas no horário ÷ doses previstas (30 dias) | Medicações |

**Score = média ponderada dos pilares que têm dados.** Pilar sem dados fica de fora e o peso dele é redistribuído entre os demais; a **cobertura** (soma dos pesos usados) mostra quanto do score está apoiado em dados reais.

## Faixas

| Score | Faixa |
|---|---|
| 85–100 | Excelente |
| 70–84 | Bom |
| 55–69 | Atenção |
| 0–54 | Prioridade |

## "Onde focar"

O app sugere os pilares com maior ganho possível: `(100 − nota) × peso`.

## A validar com a equipe clínica

- Metas individuais (gordura, cintura, água, treinos) devem vir do plano de cada paciente; hoje há valores-padrão.
- Corte de cintura diferente para homens (94/102 cm) e mulheres (80/88 cm).
- Peso dos exames fora da faixa conforme gravidade (ex.: glicada 6,5% pesa mais que ferritina levemente baixa).
- Versão do método gravada em cada cálculo (`method_version`) para que mudanças não reescrevam o passado.
