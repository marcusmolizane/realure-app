import { useEffect, useRef, useState } from 'react';
import { useStore, useScreen, useDaily, firstName } from '../store.jsx';
import { Flower, Icon, useSoon } from '../components/ui.jsx';
import { WATER_GOAL, fmtL, greeting, upcomingAppointments, apptDM } from '../data.js';

const REPLIES = {
  'Como estou evoluindo?': 'Desde junho você reduziu 7,7 kg de gordura e manteve sua massa magra, que é exatamente o que a equipe busca. Sua cintura diminuiu 9 cm. Quer abrir o gráfico em Saúde?',
  'Ideias de jantar leve': 'Dentro do seu plano alimentar: omelete de 2 ovos com espinafre e salada, ou peixe grelhado com legumes. Confirme as porções com sua nutricionista no retorno.',
  'Estou ansiosa hoje': 'Obrigado por me contar. Quer fazer 3 minutos de respiração guiada agora? Se a ansiedade continuar, posso avisar sua psicóloga para antecipar a próxima sessão.',
  'Preparar perguntas para a consulta': 'Separei 3 pontos para o seu retorno com o Dr. Frederico: sua vitamina D (24 ng/mL, abaixo da referência), as 2 noites de sono curto desta semana e a renovação do plano. Quer incluir mais algum?',
};
const FALLBACK = 'Anotado. Vou considerar isso no seu acompanhamento e, se for algo clínico, encaminho para sua equipe.';

export default function Light() {
  const { user } = useStore();
  const [s, set] = useScreen('light');
  const [water] = useDaily('water');
  const [agenda] = useScreen('agenda');
  const [draft, setDraft] = useState('');
  const soon = useSoon();
  const endRef = useRef(null);
  const msgs = s.msgs || [];
  const name = firstName(user.name);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs.length]);

  const reply = (t) => {
    if (REPLIES[t]) return REPLIES[t];
    const q = t.toLowerCase();
    if (/(água|agua|hidrat)/.test(q)) {
      const ml = (water.log || []).reduce((a, l) => a + l.ml, 0);
      return `Hoje você registrou ${fmtL(ml)} L de ${fmtL(WATER_GOAL, 1)} L. ${ml >= WATER_GOAL ? 'Meta batida, parabéns!' : 'Que tal um copo agora?'}`;
    }
    if (/(consulta|agenda|retorno)/.test(q)) {
      const n = upcomingAppointments(agenda.booked)[0];
      return n ? `Sua próxima consulta é ${n.title.toLowerCase()} em ${apptDM(n)} às ${n.time} (${n.mode.toLowerCase()}).` : 'Você não tem consultas marcadas. Posso te levar até a Agenda.';
    }
    if (/(sono|dormi|dormir)/.test(q)) return 'Na última noite você dormiu 6h10, com pontuação 74. Desligar as telas 1 hora antes de dormir costuma ajudar.';
    return FALLBACK;
  };

  const ask = (text) => {
    const t = (text || '').trim();
    if (!t) return;
    set({ msgs: [...msgs, { who: 'user', text: t }, { who: 'agent', text: reply(t) }] });
    setDraft('');
  };

  const today = [
    { pillar: 'BODY', text: 'Vitamina D3 às 20h. Seu último exame mostrou vitamina D abaixo da referência.' },
    { pillar: 'MIND', text: 'Você dormiu menos de 7h em 2 noites desta semana. Hoje, que tal desligar as telas às 22h?' },
    { pillar: 'AGENDA', text: 'Seu retorno com o Dr. Frederico está chegando. Posso preparar suas perguntas.' },
  ];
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
          <h2 className="serif" style={{ margin: 0, fontSize: 26, lineHeight: 1.1 }}>Seu dia está leve, {name}. Três coisas merecem atenção.</h2>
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
