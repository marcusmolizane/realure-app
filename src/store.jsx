import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

/*
 * Armazenamento local (versão de teste): contas e dados ficam só neste aparelho, no localStorage.
 * - realure.users        → contas cadastradas { [email]: { name, email, salt, hash, createdAt } }
 * - realure.session      → e-mail da conta conectada
 * - realure.data.<email> → dados da conta, por tela { [tela]: {...} }
 * A senha nunca é guardada em texto: guardamos um hash SHA-256 com sal.
 * Isso NÃO é segurança de servidor; serve para o teste. A versão real terá login em servidor.
 */

const USERS = 'realure.users';
const SESSION = 'realure.session';
const dataKey = (email) => 'realure.data.' + email;

export const DEMO = { email: 'ana@demo.realure', name: 'Ana Beatriz Souza', password: 'demo' };

const read = (k, fallback) => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem espaço */ } };

const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(salt + ':' + password);
  if (crypto?.subtle) return toHex(await crypto.subtle.digest('SHA-256', data));
  // Navegadores sem crypto.subtle (página sem HTTPS): hash simples só para teste local
  let h = 0; for (const b of data) h = (h * 31 + b) | 0; return 'x' + h.toString(16);
}
const newSalt = () => toHex(crypto.getRandomValues(new Uint8Array(12)));
const normEmail = (e) => (e || '').trim().toLowerCase();

export function todayKey(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [email, setEmail] = useState(() => read(SESSION, null));
  const [users, setUsers] = useState(() => read(USERS, {}));
  const [data, setData] = useState(() => (email ? read(dataKey(email), {}) : {}));
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const user = email ? users[email] || null : null;

  useEffect(() => { if (email) write(dataKey(email), data); }, [email, data]);

  const startSession = (mail, allUsers) => {
    write(SESSION, mail);
    setUsers(allUsers);
    setData(read(dataKey(mail), {}));
    setEmail(mail);
  };

  const signup = useCallback(async ({ name, email: rawEmail, password }) => {
    const mail = normEmail(rawEmail);
    const all = read(USERS, {});
    if (all[mail]) throw new Error('Já existe uma conta com esse e-mail neste aparelho. Use "Entrar".');
    const salt = newSalt();
    all[mail] = { name: name.trim(), email: mail, salt, hash: await hashPassword(password, salt), createdAt: new Date().toISOString() };
    write(USERS, all);
    startSession(mail, all);
  }, []);

  const login = useCallback(async ({ email: rawEmail, password }) => {
    const mail = normEmail(rawEmail);
    const all = read(USERS, {});
    const u = all[mail];
    if (!u || (await hashPassword(password, u.salt)) !== u.hash) throw new Error('E-mail ou senha incorretos.');
    startSession(mail, all);
  }, []);

  const loginDemo = useCallback(async () => {
    const all = read(USERS, {});
    if (!all[DEMO.email]) {
      const salt = newSalt();
      all[DEMO.email] = { name: DEMO.name, email: DEMO.email, salt, hash: await hashPassword(DEMO.password, salt), createdAt: new Date().toISOString(), demo: true };
      write(USERS, all);
    }
    startSession(DEMO.email, all);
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
    all[email] = { ...all[email], ...patch };
    write(USERS, all);
    setUsers(all);
  }, [email]);

  const resetData = useCallback(() => { setData({}); }, []);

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
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  const value = useMemo(() => ({ user, users, data, signup, login, loginDemo, logout, updateUser, resetData, setScreen, toast, showToast }),
    [user, users, data, signup, login, loginDemo, logout, updateUser, resetData, setScreen, toast, showToast]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

/* Estado de uma tela, salvo na conta. Uso: const [s, set] = useScreen('agenda'); set({ spec: 'nut' }) */
export function useScreen(key) {
  const { data, setScreen } = useStore();
  const set = useCallback((patch) => setScreen(key, patch), [key, setScreen]);
  return [data[key] || {}, set];
}

/* Estado que recomeça a cada dia (água, humor, medicação de hoje). */
export function useDaily(key) {
  const [s, set] = useScreen(key);
  const today = todayKey();
  const cur = s.day === today ? s : { day: today };
  const setDaily = useCallback((patch) => set((old) => {
    const base = old.day === todayKey() ? old : { day: todayKey() };
    const next = typeof patch === 'function' ? patch(base) : patch;
    return { ...base, ...next, day: todayKey() };
  }), [set]);
  return [cur, setDaily];
}

export const firstName = (name) => (name || '').trim().split(/\s+/)[0] || '';
export const initials = (name) => {
  const p = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!p.length) return '?';
  return ((p[0][0] || '') + (p.length > 1 ? p[1][0] : '')).toUpperCase();
};
