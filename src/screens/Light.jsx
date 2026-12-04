import { useEffect, useRef, useState } from 'react';
import { useStore, useScreen, useDayMap, firstName } from '../store.jsx';
import { Flower, Icon, useSoon } from '../components/ui.jsx';
import { WATER_GOAL, fmtL, greeting, upcomingAppointments, apptDM } from '../data.js';
import { ANALYTE, fmtDate, fmtVal, labSeries, labStatus } from '../clinical.js';
import { patientScore } from '../patient.js';
import { aiAvailable, chatLight } from '../ai.js';

/* Resumo dos exames em linguagem simples, a partir dos resultados salvos */
function examSummary(labs, demo) {
  const series = labSeries(labs, { demo });
  const rows = Object.entries(series).map(([id, list]) => ({ a: ANALYTE[id], list, last: list.at(-1), prev: list.at(-2) })).filter((r) => r.a);
  if (!rows.length) return 'Você ainda não tem exames registrados. Em Saúde › Exames, envie o laudo em PDF ou foto, ou lance os valores; aí eu comento cada indicador com você.';
  const off = rows.filter((r) => labStatus(r.a.id, r.last.value) !== 'ok');
  const better = rows.filter((r) => r.prev && labStatus(r.a.id, r.prev.value) !== 'ok' && labStatus(r.a.id, r.last.value) === 'ok');
  const last = rows.reduce((m, r) => (r.last.date > m ? r.last.date : m), '');
  let t = `Na sua coleta mais recente (${fmtDate(last)}), ${rows.length - off.length} de ${rows.length} indicadores estão na faixa de referência.`;
  if (better.length) t += ` Voltaram para a faixa: ${better.map((r) => `${r.a.name.toLowerCase()} (${fmtVal(r.prev.value)} → ${fmtVal(r.last.value)} ${r.a.unit})`).join(', ')}.`;
  if (off.length) t += ` Merece atenção: ${off.map((r) => `${r.a.name.toLowerCase()} em ${fmtVal(r.last.value)} ${r.a.unit} (referência ${r.a.refText})`).join(', ')}. Leve isso para a sua equipe na próxima consulta.`;
  return t + ' Toque em cada indicador na aba Exames para ver a evolução.';
}

const REPLIES = {
  'Como estou evoluindo?': 'Desde junho você reduziu 7,7 kg de gordura e manteve sua massa magra, que é exatamente o que a equipe busca. Sua cintura diminuiu 9 cm. Quer abrir o gráfico em Saúde?',
  'Ideias de jantar leve': 'Dentro do seu plano alimentar: omelete de 2 ovos com espinafre e salada, ou peixe grelhado com legumes. Confirme as porções com sua nutricionista no retorno.',
  'Estou ansiosa hoje': 'Obrigado por me contar. Quer fazer 3 minutos de respiração guiada agora? Se a ansiedade continuar, posso avisar sua psicóloga para antecipar a próxima sessão.',
  'Como estão meus exames?': null,
  'Ler um exame novo': null,
  'Meu Health Score': null,
  'Preparar perguntas para a consulta': 'Separei 3 pontos para o seu retorno com o Dr. Frederico: sua vitamina D (24 ng/mL, abaixo da referência), as 2 noites de sono curto desta semana e a renovação do plano. Quer incluir mais algum?',
};
/* Conta real: respostas que não dependem de dados ilustrativos */
const GENERIC = {
  'Como estou evoluindo?': 'Sua evolução aparece conforme você registra: o Health Score guarda um ponto por dia, e cada exame lançado entra no gráfico do indicador. Toque no score no Início para ver a evolução.',
  'Preparar perguntas para a consulta': 'Boa ideia. Anote: 1) os exames fora da faixa, se houver; 2) como estão sono, energia e humor; 3) dúvidas sobre medicações ou plano alimentar. Se você lançar seus exames, eu incluo os valores aqui.',
};

/* Cartões do dia a partir dos dados reais da conta */
function todayFor({ user, data, water, labs, agenda }) {
  const out = [];
  const ml = (water.log || []).reduce((a, l) => a + l.ml, 0);
  out.push({ pillar: 'ÁGUA', text: ml >= WATER_GOAL ? `Meta de água batida hoje (${fmtL(ml)} L). Muito bem!` : `Você registrou ${fmtL(ml)} L de ${fmtL(WATER_GOAL, 1)} L de água hoje. Um copo agora ajuda.` });
  const series = labSeries(labs);
  const off = Object.entries(series).filter(([id, l]) => ANALYTE[id] && labStatus(id, l.at(-1).value) !== 'ok');
  if (off.length) out.push({ pillar: 'EXAMES', text: `${off.length} indicador${off.length > 1 ? 'es' : ''} fora da faixa no último exame (${off.slice(0, 2).map(([id]) => ANALYTE[id].name.toLowerCase()).join(', ')}). Leve para sua equipe.` });
  else if (!Object.keys(series).length) out.push({ pillar: 'EXAMES', text: 'Envie seu último exame em Saúde › Exames para eu acompanhar seus indicadores.' });
  const n = upcomingAppointments(agenda.booked)[0];
  out.push(n ? { pillar: 'AGENDA', text: `${n.title} em ${apptDM(n)} às ${n.time}. Posso preparar suas perguntas.` } : { pillar: 'AGENDA', text: 'Você não tem consultas marcadas. Que tal agendar seu retorno?' });
  const hs = patientScore(user, data);
  if (hs.coverage < 40) out.push({ pillar: 'SCORE', text: 'Registre humor e treinos no app: quanto mais dados, mais preciso fica seu Health Score.' });
  return out.slice(0, 3);
}

const FALLBACK = 'Anotado. Vou considerar isso no seu acompanhamento e, se for algo clínico, encaminho para sua equipe.';

export default function Light() {
  const { user, data } = useStore();
  const [s, set] = useScreen('light');
  const [water] = useDayMap('water');
  const [labs] = useScreen('labs');
  const [thinking, setThinking] = useState(false);
  const [agenda] = useScreen('agenda');
  const [draft, setDraft] = useState('');
  const soon = useSoon();
  const endRef = useRef(null);
  const msgs = s.msgs || [];
  const name = firstName(user.name);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs.length]);

  const demo = !!user.demo;
  const reply = (t) => {
    if (!demo && GENERIC[t]) return GENERIC[t];
    if (REPLIES[t]) return REPLIES[t];
    const q = t.toLowerCase();
    if (/(ler|enviar|subir|mandar).*(exame|laudo)/.test(q)) return 'Claro. Em Saúde › Exames, toque em “Enviar exame” e escolha o PDF ou a foto do laudo. ' + (aiAvailable ? 'Eu leio os valores, você confere e eles entram nos seus gráficos de evolução.' : 'Por enquanto eu ainda não leio o arquivo sozinho: você lança os valores e eles entram nos gráficos. A leitura automática está chegando.');
    if (/(exame|laudo|colesterol|glic|vitamina|ferritina|tsh|ldl|triglic)/.test(q)) return examSummary(labs, demo);
    if (/(score|pontua|nota)/.test(q)) {
      const hs = patientScore(user, data);
      if (hs.score == null) return 'Ainda não tenho dados suficientes para calcular seu Health Score. Registre água, humor e seus exames.';
      const low = hs.parts.filter((p) => p.available).sort((a, b) => a.score - b.score)[0];
      return `Seu Health Score hoje é ${hs.score} (${hs.band.label.toLowerCase()}), com ${hs.coverage}% dos dados possíveis. O pilar com mais espaço para melhorar é ${low.label.toLowerCase()} (${low.score}/100): ${low.detail.toLowerCase()}.`;
    }
    if (/(água|agua|hidrat)/.test(q)) {
      const ml = (water.log || []).reduce((a, l) => a + l.ml, 0);
      return `Hoje você registrou ${fmtL(ml)} L de ${fmtL(WATER_GOAL, 1)} L. ${ml >= WATER_GOAL ? 'Meta batida, parabéns!' : 'Que tal um copo agora?'}`;
    }
    if (/(consulta|agenda|retorno)/.test(q)) {
      const n = upcomingAppointments(agenda.booked)[0];
      return n ? `Sua próxima consulta é ${n.title.toLowerCase()} em ${apptDM(n)} às ${n.time} (${n.mode.toLowerCase()}).` : 'Você não tem consultas marcadas. Posso te levar até a Agenda.';
    }
    if (/(sono|dormi|dormir)/.test(q)) return demo ? 'Na última noite você dormiu 6h10, com pontuação 74. Desligar as telas 1 hora antes de dormir costuma ajudar.' : 'Ainda não recebo dados de sono: a conexão com anel e relógio está chegando. Enquanto isso, mirar em 7 horas por noite e desligar as telas 1 hora antes de dormir costuma ajudar.';
    return FALLBACK;
  };

  const ask = async (text) => {
    const t = (text || '').trim();
    if (!t || thinking) return;
    setDraft('');
    const mine = [...msgs, { who: 'user', text: t }];
    if (!aiAvailable) { set({ msgs: [...mine, { who: 'agent', text: reply(t) }] }); return; }
    set({ msgs: mine });
    setThinking(true);
    try {
      const hs = patientScore(user, data);
      // contexto minimizado: sem CPF, contato ou documentos
      const context = { nome: name, score: hs.score, pilares: hs.parts.map((p) => ({ pilar: p.label, nota: p.score, detalhe: p.detail })), exames: examSummary(labs, demo), proximaConsulta: upcomingAppointments(agenda.booked)[0] || null };
      const text = await chatLight(mine.slice(-12).map((m) => ({ role: m.who === 'user' ? 'user' : 'assistant', content: m.text })), context);
      set({ msgs: [...mine, { who: 'agent', text }] });
    } catch (err) {
      set({ msgs: [...mine, { who: 'agent', text: reply(t) }] });
    } finally { setThinking(false); }
  };

  const today = demo ? [
    { pillar: 'BODY', text: 'Vitamina D3 às 20h. Seu último exame mostrou vitamina D abaixo da referência.' },
    { pillar: 'MIND', text: 'Você dormiu menos de 7h em 2 noites desta semana. Hoje, que tal desligar as telas às 22h?' },
    { pillar: 'AGENDA', text: 'Seu retorno com o Dr. Frederico está chegando. Posso preparar suas perguntas.' },
  ] : todayFor({ user, data, water, labs, agenda });
  const history = [{ who: 'agent', text: `${greeting()}, ${name}. Estou aqui para cuidar do seu bem-estar no dia a dia. Por onde quer começar?` }, ...msgs];

  return (
    <div className="screen">
      <header className="row" style={{ gap: 10, padding: 'calc(24px + var(--safe-top)) 16px 14px 8px', borderBottom: '1px solid var(--line)' }}>
        <a href="#/" className="back" aria-label="Voltar"><Icon.back /></a>
        <div aria-hidden="true" className="avatar" style={{ width: 48, height: 48 }}><Flower size={28} /></div>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className="eyebrow">Agente de bem-estar</span>
          <h1 className="h1" style={{ fontSize: 30, lineHeight: 1 }}>Light</h1>
        </div>
        <span className="row small muted" style={{ gap: 6 }}><span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 4, background: '#7C9A3A' }} />Disponível</span>
      </header>

      <main className="scroll no-nav" style={{ paddingTop: 16 }}>
        <section aria-label="Hoje para você" className="hero" style={{ padding: 18, gap: 12 }}>
          <span className="eyebrow">Hoje para você</span>
          <h2 className="serif" style={{ margin: 0, fontSize: 26, lineHeight: 1.1 }}>{demo ? `Seu dia está leve, ${name}. Três coisas merecem atenção.` : `${name}, ${today.length === 1 ? 'uma coisa merece' : today.length + ' coisas merecem'} atenção hoje.`}</h2>
          {today.map((t) => (
            <div key={t.pillar} className="row" style={{ alignItems: 'flex-start', paddingTop: 10, borderTop: '1px solid rgba(22,21,18,0.12)' }}>
              <span className="pill white" style={{ fontSize: 11, letterSpacing: '0.12em', padding: '3px 8px', color: 'var(--olive-dk)' }}>{t.pillar}</span>
              <span style={{ fontSize: 14, lineHeight: 1.4 }}>{t.text}</span>
            </div>
          ))}
        </section>

        <div className="row" style={{ alignItems: 'flex-start', gap: 8, padding: '0 4px' }}>
          <span style={{ flexShrink: 0, marginTop: 2 }}><Icon.lock /></span>
          <p className="note">O Light usa seu plano, objetivos, medições, exames, medicações e agenda para te orientar. Ele não substitui sua equipe: o que for clínico vai para ela.</p>
        </div>

        <section aria-label="Conversa" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {history.map((m, i) => {
            const mine = m.who === 'user';
            return (
              <div key={i} style={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start' }}>
                <p style={{ margin: 0, maxWidth: '82%', padding: '12px 14px', borderRadius: mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px', background: mine ? 'var(--butter)' : '#fff', border: '1px solid ' + (mine ? 'var(--butter)' : 'var(--line)'), fontSize: 14, lineHeight: 1.45 }}>{m.text}</p>
              </div>
            );
          })}
          {thinking && <p className="small muted" style={{ margin: 0 }}>Light está escrevendo…</p>}
        </section>

        <section aria-label="Sugestões" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="eyebrow">Pergunte ao Light</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {Object.keys(REPLIES).map((k) => (
              <button key={k} type="button" className="chip round" style={{ fontWeight: 500 }} onClick={() => ask(k)}>{k}</button>
            ))}
          </div>
        </section>

        <section aria-label="Equipe humana" className="card" style={{ flexDirection: 'row', alignItems: 'center', padding: '14px 16px', borderRadius: 18 }}>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Prefere falar com uma pessoa?</span>
            <span className="small muted">Sua equipe responde em horário comercial</span>
          </div>
          <button type="button" className="btn ghost sm" onClick={soon('Conversa com a equipe')}>Falar com a equipe</button>
        </section>
        {msgs.length > 0 && <button type="button" className="btn sm" style={{ alignSelf: 'center', background: 'transparent', color: 'var(--olive)' }} onClick={() => set({ msgs: [] })}>Limpar conversa</button>}
        <div ref={endRef} />
      </main>

      <form className="row" onSubmit={(e) => { e.preventDefault(); ask(draft); }}
        style={{ gap: 8, padding: '10px 12px calc(12px + var(--safe-bottom)) 16px', background: '#fff', borderTop: '1px solid var(--line)' }}>
        <label htmlFor="light-msg" className="sr-only">Mensagem para o Light</label>
        <input id="light-msg" className="input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Escreva para o Light…" autoComplete="off"
          style={{ flex: 1, minWidth: 0, minHeight: 46, borderRadius: 999, background: 'var(--cream)' }} />
        <button type="submit" aria-label="Enviar mensagem" className="btn" style={{ width: 46, height: 46, padding: 0, borderRadius: 23, flexShrink: 0 }}><Icon.send /></button>
      </form>
    </div>
  );
}
