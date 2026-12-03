import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

/*
 * Armazenamento local (versão de teste): contas e dados ficam só neste aparelho.
 * - realure.users        → contas { [email]: Conta }
 * - realure.session      → e-mail da conta conectada
 * - realure.data.<email> → dados da conta, por tela/assunto
 * - arquivos (exames, fotos) → IndexedDB, ver files.js
 *
 * Conta: { name, email, role: 'paciente'|'profissional', salt, hash, createdAt, demo?, photo? (dataURL 256px),
 *          profile: { birth, cpf, phone, city, job }, health: { height, blood, allergies, conditions, insurance },
 *          emergency: { name, relation, phone }, pro: { council, number, uf, specialty }, consents: [...] }
 *
 * A senha nunca é guardada em texto: hash SHA-256 com sal. Isto NÃO substitui o login do servidor (versão 0.3),
 * onde senha, sessão e criptografia ficam no Supabase. O modelo do banco está em supabase/migrations.
 */

const USERS = 'realure.users';
const SESSION = 'realure.session';
export const dataKey = (email) => 'realure.data.' + email;

export const CONSENT_VERSION = '2026-12-v1';
export const DEMO_PATIENT = { email: 'ana@demo.realure', name: 'Ana Beatriz Souza', role: 'paciente' };
export const DEMO_PRO = { email: 'frederico@demo.realure', name: 'Frederico Chaves', role: 'profissional' };

export const read = (k, fallback) => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};
const write = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; }
};

const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(salt + ':' + password);
  if (crypto?.subtle) return toHex(await crypto.subtle.digest('SHA-256', data));
  let h = 0; for (const b of data) h = (h * 31 + b) | 0; return 'x' + h.toString(16);
}
const newSalt = () => toHex(crypto.getRandomValues(new Uint8Array(12)));
const normEmail = (e) => (e || '').trim().toLowerCase();

export function todayKey(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export function daysAgoKey(n) { const d = new Date(); d.setDate(d.getDate() - n); return todayKey(d); }

const DEMO_SEED = {
  [DEMO_PATIENT.email]: { ...DEMO_PATIENT, demo: true, profile: { birth: '14/03/1984', cpf: '123.456.789-09', phone: '(19) 99876-5421', city: 'São João da Boa Vista – SP', job: 'Arquiteta' },
    health: { height: '1,64', blood: 'O+', allergies: 'Nenhuma', conditions: 'Pré-diabetes (2026, revertida)', insurance: 'Particular' },
    emergency: { name: 'Marcos Souza', relation: 'Cônjuge', phone: '(19) 99712-3348' },
    consents: [{ type: 'dados_saude', version: CONSENT_VERSION, granted: true, at: '2026-06-15T10:00:00Z' }], createdAt: '2026-06-15T10:00:00Z' },
  [DEMO_PRO.email]: { ...DEMO_PRO, demo: true, pro: { title: 'Dr.', council: 'CRM', number: '123456', uf: 'SP', specialty: 'Medicina do estilo de vida' },
    profile: { phone: '(19) 3634-0000', city: 'São João da Boa Vista – SP' }, consents: [{ type: 'termos', version: CONSENT_VERSION, granted: true, at: '2026-06-01T10:00:00Z' }], createdAt: '2026-06-01T10:00:00Z' },
};

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [email, setEmail] = useState(() => read(SESSION, null));
  const [users, setUsers] = useState(() => read(USERS, {}));
  const [data, setData] = useState(() => (email ? read(dataKey(email), {}) : {}));
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const user = email ? users[email] || null : null;

  useEffect(() => {
    if (email && !write(dataKey(email), data)) showToast('Sem espaço no aparelho para salvar. Apague arquivos antigos.');
  }, [email, data]); // eslint-disable-line

  const startSession = (mail, allUsers) => {
    write(SESSION, mail);
    setUsers(allUsers);
    setData(read(dataKey(mail), {}));
    setEmail(mail);
    location.hash = '#/';
  };

  const signup = useCallback(async ({ name, email: rawEmail, password, role, pro, consent }) => {
    const mail = normEmail(rawEmail);
    const all = read(USERS, {});
    if (all[mail]) throw new Error('Já existe uma conta com esse e-mail neste aparelho. Use "Entrar".');
    const salt = newSalt();
    const at = new Date().toISOString();
    all[mail] = {
      name: name.trim(), email: mail, role, salt, hash: await hashPassword(password, salt), createdAt: at,
      profile: {}, health: {}, emergency: {}, ...(role === 'profissional' ? { pro } : {}),
      consents: [
        { type: 'termos', version: CONSENT_VERSION, granted: true, at },
        ...(role === 'paciente' ? [{ type: 'dados_saude', version: CONSENT_VERSION, granted: !!consent, at }] : []),
      ],
    };
    write(USERS, all);
    startSession(mail, all);
  }, []);

  const login = useCallback(async ({ email: rawEmail, password }) => {
    const mail = normEmail(rawEmail);
    const all = read(USERS, {});
    const u = all[mail];
    if (!u || u.demo || (await hashPassword(password, u.salt)) !== u.hash) throw new Error('E-mail ou senha incorretos.');
    startSession(mail, all);
  }, []);

  const loginDemo = useCallback((which) => {
    const all = read(USERS, {});
    const seed = which === 'pro' ? DEMO_PRO : DEMO_PATIENT;
    // as duas contas de demonstração existem juntas: a paciente Ana aparece na carteira do Dr. Frederico
    for (const d of [DEMO_PATIENT, DEMO_PRO]) if (!all[d.email]) all[d.email] = DEMO_SEED[d.email];
    write(USERS, all);
    startSession(seed.email, all);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION);
    setEmail(null);
    setData({});
    location.hash = '#/';
  }, []);

  const updateUser = useCallback((patch) => {
    const all = read(USERS, {});
    if (!all[email]) return;
    all[email] = typeof patch === 'function' ? patch(all[email]) : { ...all[email], ...patch };
    write(USERS, all);
    setUsers(all);
  }, [email]);

  const resetData = useCallback(() => { setData({}); }, []);

  /* LGPD (art. 18, VI): eliminação da conta e dos dados deste aparelho */
  const deleteAccount = useCallback(() => {
    const all = read(USERS, {});
    delete all[email];
    write(USERS, all);
    localStorage.removeItem(dataKey(email));
    localStorage.removeItem('realure.access.' + email);
    localStorage.removeItem(SESSION);
    setUsers(all);
    setEmail(null);
    setData({});
    location.hash = '#/';
  }, [email]);

  const setScreen = useCallback((key, patch) => {
    setData((d) => {
      const cur = d[key] || {};
      const next = typeof patch === 'function' ? patch(cur) : { ...cur, ...patch };
      return { ...d, [key]: next };
    });
  }, []);

  const showToast = useCallback((msg) => {
    clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  const value = useMemo(() => ({ user, users, data, signup, login, loginDemo, logout, updateUser, resetData, deleteAccount, setScreen, toast, showToast }),
    [user, users, data, signup, login, loginDemo, logout, updateUser, resetData, deleteAccount, setScreen, toast, showToast]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

/* Estado de uma tela/assunto, salvo na conta. Uso: const [s, set] = useScreen('agenda'); set({ spec: 'nut' }) */
export function useScreen(key) {
  const { data, setScreen } = useStore();
  const set = useCallback((patch) => setScreen(key, patch), [key, setScreen]);
  return [data[key] || {}, set];
}

/*
 * Registro por dia, com histórico (água, humor, medicação do dia).
 * Guardado como { 'AAAA-MM-DD': valor }. Retorna [valorDeHoje, alterarHoje, mapaCompleto].
 */
export function useDayMap(key, empty = {}) {
  const [map, set] = useScreen(key);
  const today = todayKey();
  const cur = map[today] ?? empty;
  const setToday = useCallback((patch) => set((m) => {
    const k = todayKey();
    const old = m[k] ?? empty;
    const next = typeof patch === 'function' ? patch(old) : { ...old, ...patch };
    return { ...m, [k]: next };
  }), [set]); // eslint-disable-line
  return [cur, setToday, map];
}

export const firstName = (name) => (name || '').trim().split(/\s+/)[0] || '';
export const initials = (name) => {
  const p = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!p.length) return '?';
  return ((p[0][0] || '') + (p.length > 1 ? p[1][0] : '')).toUpperCase();
};
/* Tratamento (Dr., Dra., Nutri.…) é escolhido pelo próprio profissional no perfil */
export const displayName = (u) => (u?.role === 'profissional' && u?.pro?.title ? u.pro.title + ' ' : '') + (u?.name || '');

/* Leitura de outra conta neste aparelho (usada pela carteira do profissional, só com consentimento do paciente). */
export const readAccountData = (email) => read(dataKey(email), {});
export const readAllUsers = () => read(USERS, {});
