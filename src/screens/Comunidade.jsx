import { useState } from 'react';
import { useScreen, useStore, initials, firstName } from '../store.jsx';
import { Icon, Top } from '../components/ui.jsx';
import { PILLAR_TAG } from '../data.js';

const POSTS = [
  { id: 1, ini: 'JM', name: 'Juliana M.', meta: 'há 2 h · na Realure há 6 meses', tag: 'FITNESS', text: 'Corri 5 km sem parar pela primeira vez! Em junho eu cansava subindo um lance de escada.', likes: 48, comments: 12, av: '#E9E4D0' },
  { id: 2, ini: 'R', name: 'Equipe Realure', meta: 'há 5 h · conteúdo oficial', tag: 'MIND', text: 'Saiu o vídeo da semana: sono, hormônios e fome. Qual hábito da noite mais te ajuda a dormir bem?', likes: 64, comments: 32, av: '#F3E6A6' },
  { id: 3, ini: 'CS', name: 'Carla S.', meta: 'ontem · grupo Receitas leves', tag: 'BODY', text: 'Jantar de hoje: abobrinha recheada com frango e ricota. Rendeu 4 porções, posto o passo a passo nos comentários.', likes: 27, comments: 9, av: '#FCE5CD' },
  { id: 4, ini: 'PR', name: 'Paula R.', meta: 'ontem · grupo Caminhada de sábado', tag: 'SOCIAL', text: 'Quem vem na caminhada de sábado? Vou levar água de coco para todo mundo.', likes: 19, comments: 15, av: '#EFEBD3' },
];
const GROUPS = [
  ['walk', 'Caminhada de sábado', 'São João da Boa Vista · 38 participantes'],
  ['food', 'Receitas leves', '124 participantes · 3 posts hoje'],
  ['mind', 'Mente em paz', 'Com mediação da psicóloga · 76 participantes'],
  ['40', 'Mulheres 40+', 'Hormônios, energia e rotina · 91 participantes'],
  ['gym', 'Começando na musculação', '53 participantes'],
];
const EVENTS = [
  ['05', 'Caminhada em grupo', 'Sábado, 7h · [ponto de encontro] · 21 confirmadas'],
  ['09', 'Roda de conversa: ansiedade e comida', 'Quarta, 19h · online, com a psicóloga · 34 confirmadas'],
  ['12', 'Aula aberta de yoga', 'Sábado, 8h · Clínica Realure · 15 vagas'],
];

function Toggle({ on, onLabel, offLabel, onClick, small }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="btn sm" style={{ background: on ? 'var(--butter)' : '#fff', border: '1px solid ' + (on ? 'var(--butter-bd)' : 'var(--ink)'), minHeight: small ? 36 : 38, alignSelf: small ? 'flex-start' : undefined }}>
      {on ? onLabel : offLabel}
    </button>
  );
}

export default function Comunidade() {
  const { user } = useStore();
  const [s, set] = useScreen('comunidade');
  const [draft, setDraft] = useState('');
  const [writing, setWriting] = useState(false);
  const tab = s.tab || 'feed';
  const likes = s.likes || {};
  const joined = s.joined || { walk: true };
  const going = s.going || {};
  const mine = s.mine || [];

  const publish = () => {
    const t = draft.trim();
    if (!t) return;
    const p = { id: 'm' + Date.now(), ini: initials(user.name), name: firstName(user.name) + ' (você)', meta: 'agora', tag: 'SOCIAL', text: t, likes: 0, comments: 0, av: '#F3E6A6' };
    set({ mine: [p, ...mine] });
    setDraft(''); setWriting(false);
  };

  return (
    <div className="screen">
      <Top eyebrow="Pilar Social" title="Comunidade Realure">
        <div role="tablist" aria-label="Seções da comunidade" className="seg" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {[['feed', 'Feed'], ['groups', 'Grupos'], ['events', 'Encontros']].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={k === tab} className={k === tab ? 'on' : ''} onClick={() => set({ tab: k })}>{l}</button>
          ))}
        </div>
      </Top>
      <main className="scroll tight">
        {tab === 'feed' && (
          <>
            <div className="card" style={{ padding: 12, borderRadius: 18, gap: 10 }}>
              <div className="row" style={{ gap: 10 }}>
                <div aria-hidden="true" className="avatar" style={{ width: 40, height: 40, fontSize: 14 }}>{initials(user.name)}</div>
                {writing ? (
                  <textarea autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} placeholder="Compartilhe uma conquista ou dúvida…" aria-label="Nova publicação"
                    className="input" style={{ flex: 1, padding: '10px 14px', fontSize: 15, resize: 'none', background: 'var(--cream)' }} />
                ) : (
                  <button type="button" onClick={() => setWriting(true)} style={{ flex: 1, minHeight: 44, padding: '0 14px', borderRadius: 999, border: '1px solid var(--line)', background: 'var(--cream)', color: 'var(--olive)', fontSize: 14, textAlign: 'left' }}>Compartilhe uma conquista ou dúvida…</button>
                )}
              </div>
              {writing && (
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <button type="button" className="btn ghost sm" onClick={() => { setWriting(false); setDraft(''); }}>Cancelar</button>
                  <button type="button" className="btn sm" disabled={!draft.trim()} onClick={publish}>Publicar</button>
                </div>
              )}
            </div>

            {[...mine, ...POSTS].map((p) => {
              const on = !!likes[p.id];
              const tag = PILLAR_TAG[p.tag];
              return (
                <article key={p.id} className="card" style={{ gap: 10 }}>
                  <div className="row" style={{ gap: 10 }}>
                    <div aria-hidden="true" className="avatar" style={{ width: 40, height: 40, fontSize: 14, background: p.av }}>{p.ini}</div>
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <span style={{ fontSize: 14, fontWeight: 600 }}>{p.name}</span>
                      <span className="small muted">{p.meta}</span>
                    </div>
                    <span className="pill" style={{ fontSize: 11, letterSpacing: '0.12em', padding: '3px 8px', background: tag.bg, color: tag.fg }}>{p.tag}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{p.text}</p>
                  <div style={{ display: 'flex', gap: 8, paddingTop: 4, borderTop: '1px solid var(--line-soft)' }}>
                    <button type="button" aria-pressed={on} onClick={() => set({ likes: { ...likes, [p.id]: !on } })} className="btn sm" style={{ minHeight: 40, background: on ? 'var(--butter)' : 'var(--cream)' }}><Icon.heart filled={on} />Apoiar · {p.likes + (on ? 1 : 0)}</button>
                    <span className="btn sm" style={{ minHeight: 40, background: 'transparent' }}>Comentários · {p.comments}</span>
                  </div>
                </article>
              );
            })}
          </>
        )}

        {tab === 'groups' && GROUPS.map(([id, name, meta]) => (
          <div key={id} className="card" style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 18 }}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{name}</span>
              <span className="small muted">{meta}</span>
            </div>
            <Toggle on={!!joined[id]} onLabel="Participando" offLabel="Entrar" onClick={() => set({ joined: { ...joined, [id]: !joined[id] } })} />
          </div>
        ))}

        {tab === 'events' && EVENTS.map(([day, title, meta], i) => (
          <div key={i} className="card" style={{ flexDirection: 'row', padding: 14, borderRadius: 18 }}>
            <div style={{ width: 52, height: 58, flexShrink: 0, borderRadius: 12, background: 'var(--peach)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span className="serif" style={{ fontSize: 24, fontWeight: 600, lineHeight: 1 }}>{day}</span>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--peach-ink)' }}>DEZ</span>
            </div>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{title}</span>
              <span className="small muted">{meta}</span>
              <Toggle small on={!!going[i]} onLabel="Presença confirmada" offLabel="Confirmar presença" onClick={() => set({ going: { ...going, [i]: !going[i] } })} />
            </div>
          </div>
        ))}

        <p className="note" style={{ marginTop: 4 }}>Espaço moderado pela equipe Realure. Respeite a privacidade de todas. Dúvidas clínicas vão para a sua equipe, não para o feed.
          {tab === 'feed' && ' Nesta versão de teste, suas publicações ficam só no seu aparelho.'}</p>
      </main>
    </div>
  );
}
