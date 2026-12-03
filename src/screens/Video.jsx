import { useEffect, useState } from 'react';
import { useScreen, todayKey } from '../store.jsx';
import { Flower, Icon, PILLAR_FOCUS, Switch, TopBack } from '../components/ui.jsx';

const DURATION = 482; // 8:02
const THUMBS = { Body: '#F3E6A6', Mind: '#EFEBD3', Social: '#FCE5CD', Fitness: '#E9E4D0' };
const PAST = [
  ['Body', 24, 'Proteína: quanto você realmente precisa', '7 min · assistido'],
  ['Fitness', 23, 'Força depois dos 40: por que musculação importa', '9 min · assistido'],
  ['Social', 22, 'Relações que nutrem', '6 min · não assistido'],
  ['Mind', 21, 'Fome emocional: como reconhecer', '8 min · assistido'],
];
const mmss = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

export default function Video() {
  const [s, set] = useScreen('video');
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(s.pos || 0);

  // Player simulado: avança o tempo enquanto "toca" (o vídeo real virá da plataforma da clínica)
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setPos((p) => {
      const n = Math.min(DURATION, p + 1);
      if (n >= DURATION) setPlaying(false);
      return n;
    }), 1000);
    return () => clearInterval(id);
  }, [playing]);
  useEffect(() => { if (!playing) set({ pos }); }, [playing]); // eslint-disable-line

  const nights = s.nights ?? 2;
  const today = s.lastNight === todayKey();
  const notifyOn = s.notify ?? true;

  return (
    <div className="screen">
      <TopBack eyebrow="Conteúdo da semana" title="Vídeo semanal" />
      <main className="scroll" style={{ paddingTop: 8 }}>
        <section aria-label="Vídeo desta semana" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9.4', borderRadius: 20, overflow: 'hidden', background: 'var(--butter)' }}>
            <svg aria-hidden="true" width="240" height="240" viewBox="0 0 24 24" fill="none" stroke="#D9C977" strokeWidth="0.5" style={{ position: 'absolute', right: -40, top: -22 }}>
              <circle cx="12" cy="12" r="3" /><circle cx="12" cy="5.6" r="3" fill="#EADB8F" /><circle cx="17.54" cy="8.8" r="3" /><circle cx="17.54" cy="15.2" r="3" /><circle cx="12" cy="18.4" r="3" /><circle cx="6.46" cy="15.2" r="3" /><circle cx="6.46" cy="8.8" r="3" />
            </svg>
            <div style={{ position: 'absolute', left: 18, top: 16, display: 'flex', gap: 6 }}>
              <span className="pill" style={{ fontSize: 11, letterSpacing: '0.14em', background: 'rgba(255,255,255,0.75)', color: 'var(--ink)' }}>SEMANA 25</span>
              <span className="pill" style={{ fontSize: 11, letterSpacing: '0.14em', background: 'rgba(255,255,255,0.75)', color: 'var(--ink)' }}>PILAR MIND</span>
            </div>
            <button type="button" onClick={() => { if (pos >= DURATION) setPos(0); setPlaying(!playing); }} aria-label={playing ? 'Pausar vídeo' : 'Assistir vídeo'}
              style={{ position: 'absolute', left: '50%', top: '50%', width: 64, height: 64, margin: '-32px 0 0 -32px', borderRadius: 32, border: 'none', background: '#fff', boxShadow: '0 6px 20px rgba(22,21,18,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {playing ? <Icon.pause /> : <Icon.play size={26} />}
            </button>
            <div className="row" style={{ position: 'absolute', left: 18, right: 18, bottom: 14, gap: 10 }}>
              <div style={{ flex: 1, height: 4, borderRadius: 2, background: 'rgba(22,21,18,0.15)', overflow: 'hidden' }}><div style={{ width: (pos / DURATION) * 100 + '%', height: 4, background: 'var(--ink)' }} /></div>
              <span style={{ fontSize: 12, fontWeight: 600 }}>{pos > 0 ? mmss(pos) + ' / ' : ''}{mmss(DURATION)}</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <h2 className="serif" style={{ margin: 0, fontSize: 30, lineHeight: 1.08 }}>Sono, hormônios e fome: o que acontece à noite</h2>
            <span className="muted" style={{ fontSize: 13 }}>Com Dr. Frederico Chaves · 8 min · publicado segunda, 30/11</span>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: 'var(--olive-dk)' }}>Por que noites curtas aumentam a vontade de doce no dia seguinte, e três ajustes simples na rotina da noite.</p>
          </div>
        </section>

        <section aria-label="Prática da semana" className="card">
          <span className="eyebrow">Prática da semana</span>
          <span style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.35 }}>Desligar as telas 1 hora antes de dormir em 5 noites</span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6 }}>
            {[0, 1, 2, 3, 4].map((i) => <div key={i} style={{ height: 8, borderRadius: 4, background: i < nights ? '#5B5638' : 'var(--track)' }} />)}
          </div>
          <div className="between">
            <span className="muted" style={{ fontSize: 13 }}>{nights} de 5 noites</span>
            <button type="button" className="btn sm" disabled={today || nights >= 5} onClick={() => set({ nights: Math.min(5, nights + 1), lastNight: todayKey() })}>{nights >= 5 ? 'Concluído!' : today ? 'Registrado hoje' : 'Fiz hoje'}</button>
          </div>
        </section>

        <a href="#/comunidade" className="between" style={{ background: 'var(--peach)', borderRadius: 18, padding: '14px 16px', textDecoration: 'none', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Conversar sobre o vídeo na comunidade</span>
            <span style={{ fontSize: 12, color: 'var(--peach-ink)' }}>32 comentários de outras participantes</span>
          </div>
          <Icon.chevron />
        </a>

        <section aria-label="Vídeos anteriores" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="h2">Semanas anteriores</h2>
          {PAST.map(([p, w, title, meta]) => (
            <div key={w} className="card" style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 16 }}>
              <div style={{ width: 72, height: 54, flexShrink: 0, borderRadius: 10, background: THUMBS[p], display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Flower size={26} focus={PILLAR_FOCUS[p]} /></div>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.12em', color: 'var(--olive)' }}>SEMANA {w} · {p.toUpperCase()}</span>
                <span style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.3 }}>{title}</span>
                <span className="small muted">{meta}</span>
              </div>
            </div>
          ))}
        </section>

        <section aria-label="Aviso de novos vídeos" className="card between" style={{ flexDirection: 'row', padding: '14px 16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Avisar quando sair o novo vídeo</span>
            <span className="small muted">Toda segunda-feira às 7h</span>
          </div>
          <Switch on={notifyOn} onChange={(v) => set({ notify: v })} label="Avisar quando sair o novo vídeo" />
        </section>
      </main>
    </div>
  );
}
