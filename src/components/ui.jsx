import { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { getFile } from '../files.js';

/* Flor de 7 círculos da Realure, todos iguais (logo). `focus` opcional = índice do círculo preenchido (pilar em foco). */
const PETALS = [[12, 12], [12, 5.6], [17.54, 8.8], [17.54, 15.2], [12, 18.4], [6.46, 15.2], [6.46, 8.8]];
export function Flower({ size = 24, stroke = 1.2, focus = -1, color = '#5B5638', style }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} style={style}>
      {PETALS.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="3" fill={i === focus ? color : 'none'} />)}
    </svg>
  );
}
export const PILLAR_FOCUS = { Body: 1, Mind: 2, Social: 3, Fitness: 6 };

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
export const Icon = {
  home: () => <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" {...P}><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>,
  health: () => <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" {...P}><polyline points="3 12 7 12 10 4 14 20 17 12 21 12" /></svg>,
  people: () => <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" {...P}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 3-5.5 6.5-5.5s6.5 1.9 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2.1.6 3.5 2.3 3.5 5.2" /></svg>,
  calendar: () => <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" {...P}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>,
  pill: ({ size = 24 } = {}) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" {...P}><path d="M10.5 20.5 20.5 10.5a4.95 4.95 0 1 0-7-7L3.5 13.5a4.95 4.95 0 1 0 7 7Z" /><path d="m8.5 8.5 7 7" /></svg>,
  back: () => <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" {...P} strokeWidth="2"><path d="m15 18-6-6 6-6" /></svg>,
  chevron: () => <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" {...P} strokeWidth="2"><path d="m9 18 6-6-6-6" /></svg>,
  check: ({ size = 16, width = 2.2 } = {}) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" {...P} strokeWidth={width}><path d="M20 6 9 17l-5-5" /></svg>,
  alert: ({ size = 16 } = {}) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" {...P} strokeWidth="2.4"><path d="M12 7v6M12 17h.01" /></svg>,
  play: ({ size = 16 } = {}) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>,
  pause: ({ size = 26 } = {}) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>,
  send: () => <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" {...P} strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  lock: () => <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" {...P} stroke="#5B5638" strokeWidth="2"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>,
  heart: ({ filled }) => <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" {...P} strokeWidth="2" fill={filled ? 'currentColor' : 'none'}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>,
  doc: () => <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" {...P}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></svg>,
  run: () => <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" {...P}><circle cx="13" cy="4" r="2" /><path d="m6 21 3-7 3 2v5M9 14l1-5 4 2 3 3M10 9 7 10l-1 3" /></svg>,
  ring: () => <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><ellipse cx="12" cy="13" rx="8" ry="7" /><ellipse cx="12" cy="13" rx="5" ry="4.2" /><path d="M10 5.5h4" /></svg>,
  user: () => <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" {...P}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>,
  upload: ({ size = 20 } = {}) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" {...P} strokeWidth="2"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>,
  camera: ({ size = 20 } = {}) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" {...P}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>,
  trash: ({ size = 18 } = {}) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" {...P}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>,
  plus: ({ size = 18 } = {}) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" {...P} strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>,
  watch: () => <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" {...P}><rect x="6" y="6" width="12" height="12" rx="3" /><path d="M9 6l.6-3h4.8l.6 3M9 18l.6 3h4.8l.6-3M12 10v2.5l1.5 1" /></svg>,
};

const TABS = [
  { href: '#/', label: 'Início', icon: Icon.home, match: ['/', '/objetivos', '/plano', '/video', '/perfil', '/dispositivos', '/score', '/privacidade', '/termos'] },
  { href: '#/saude', label: 'Saúde', icon: Icon.health, match: ['/saude', '/exames', '/sono', '/hidratacao', '/exercicios'] },
  { href: '#/comunidade', label: 'Comunidade', icon: Icon.people, match: ['/comunidade'] },
  { href: '#/agenda', label: 'Agenda', icon: Icon.calendar, match: ['/agenda'] },
  { href: '#/tratamento', label: 'Tratamento', icon: Icon.pill, match: ['/tratamento'] },
];

const PRO_TABS = [
  { href: '#/', label: 'Pacientes', icon: Icon.people, match: ['/', '/paciente'] },
  { href: '#/agenda', label: 'Agenda', icon: Icon.calendar, match: ['/agenda'] },
  { href: '#/perfil', label: 'Perfil', icon: Icon.user, match: ['/perfil', '/privacidade', '/termos'] },
];

export function Nav({ path, pro }) {
  return (
    <nav className="nav" aria-label="Navegação principal">
      {(pro ? PRO_TABS : TABS).map((t) => {
        const on = t.match.includes(path);
        return (
          <a key={t.href} href={t.href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>
            <t.icon />{t.label}
          </a>
        );
      })}
    </nav>
  );
}

export function Fab() {
  return (
    <a href="#/light" className="fab" aria-label="Abrir Light, seu agente de bem-estar">
      <Flower size={30} />
    </a>
  );
}

export function Switch({ on, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={'switch' + (on ? ' on' : '')} onClick={() => onChange(!on)}>
      <span />
    </button>
  );
}

export function SwitchRow({ label, hint, on, onChange }) {
  return (
    <div className="between sep-row" style={{ padding: '10px 0', gap: 12 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 14, fontWeight: 500 }}>{label}</span>
        {hint && <span className="small muted">{hint}</span>}
      </div>
      <Switch on={on} onChange={onChange} label={label} />
    </div>
  );
}

export function Top({ eyebrow, title, children }) {
  return (
    <header className="top">
      <div className="titles"><span className="eyebrow">{eyebrow}</span><h1 className="h1">{title}</h1></div>
      {children}
    </header>
  );
}

export function TopBack({ eyebrow, title, back = '#/' }) {
  return (
    <header className="top-back">
      <a href={back} className="back" aria-label="Voltar"><Icon.back /></a>
      <div className="titles"><span className="eyebrow">{eyebrow}</span><h1 className="h1">{title}</h1></div>
    </header>
  );
}

/* Gráfico de barras simples. items: [{ label, value, text, color }] */
export function Bars({ items, height = 130, goalPx, maxBar = 30 }) {
  const cols = `repeat(${items.length}, minmax(0, 1fr))`;
  return (
    <>
      <div className="bars" style={{ height, gridTemplateColumns: cols }}>
        {goalPx != null && <div className="goal" style={{ bottom: goalPx }} />}
        {items.map((b, i) => (
          <div className="col" key={i}>
            <span>{b.text}</span>
            <div style={{ height: b.h, background: b.color, maxWidth: maxBar }} />
          </div>
        ))}
      </div>
      <div className="bars-labels" style={{ gridTemplateColumns: cols }}>
        {items.map((b, i) => <span key={i}>{b.label}</span>)}
      </div>
    </>
  );
}

/* Anel de progresso */
export function Ring({ pct, size = 64, width = 3.5, label }) {
  return (
    <svg {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} width={size} height={size} viewBox="0 0 36 36">
      <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(22,21,18,0.12)" strokeWidth={width} />
      {pct > 0 && <circle cx="18" cy="18" r="15.9" fill="none" stroke="#5B5638" strokeWidth={width} strokeLinecap="round" strokeDasharray={`${pct} 100`} transform="rotate(-90 18 18)" style={{ transition: 'stroke-dasharray .3s' }} />}
    </svg>
  );
}

/* Botão para ações que ainda não existem nesta versão de teste */
export function useSoon() {
  const { showToast } = useStore();
  return (what) => () => showToast((what ? what + ': ' : '') + 'disponível na próxima versão.');
}

/* Foto da conta, ou as iniciais quando não houver foto */
export function Avatar({ user, size = 40, fontSize, serif, style }) {
  const name = user?.name || '';
  const p = name.trim().split(/\s+/).filter(Boolean);
  const ini = p.length ? ((p[0][0] || '') + (p.length > 1 ? p[1][0] : '')).toUpperCase() : '?';
  return (
    <div aria-hidden="true" className={'avatar' + (serif ? ' serif' : '')}
      style={{ width: size, height: size, fontSize: fontSize || Math.round(size * 0.36), overflow: 'hidden', ...style }}>
      {user?.photo ? <img src={user.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : ini}
    </div>
  );
}

export function Field({ id, label, hint, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p className="error">{error}</p> : hint ? <p className="note">{hint}</p> : null}
    </div>
  );
}

/* Painel que sobe de baixo (formulários rápidos) */
export function Sheet({ title, onClose, children }) {
  return (
    <div className="sheet-bg" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="between">
          <h2 className="serif" style={{ margin: 0, fontSize: 26 }}>{title}</h2>
          <button type="button" className="back" aria-label="Fechar" onClick={onClose} style={{ marginRight: -10 }}>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* Imagem guardada no IndexedDB do aparelho */
export function useFileURL(id) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let u = null, alive = true;
    if (id) getFile(id).then((b) => { if (alive && b) { u = URL.createObjectURL(b); setUrl(u); } }).catch(() => {});
    return () => { alive = false; if (u) URL.revokeObjectURL(u); };
  }, [id]);
  return url;
}
export function FileImg({ id, alt = '', style }) {
  const url = useFileURL(id);
  return url ? <img src={url} alt={alt} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...style }} /> : null;
}
