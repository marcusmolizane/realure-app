import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

/*
 * Contas reais ficam no servidor (Supabase, ver cloud.js): login, perfil e dados de cada tela, com cópia local.
 * As contas de demonstração (e as de teste da 0.2) continuam só neste aparelho:
 * - realure.users        → contas { [email]: Conta }
 * - realure.session      → e-mail da conta conectada
 * - realure.data.<email> → dados da conta, por tela/assunto
 * - arquivos (exames, fotos) → IndexedDB, ver files.js
 *
 * Conta: { name, email, role: 'paciente'|'profissional', salt, hash, createdAt, demo?, photo? (dataURL 256px),
 *          profile: { birth, cpf, phone, city, job }, health: { height, blood, allergies, conditions, insurance },
 *          emergency: { name, relation, phone }, pro: { council, number, uf, specialty }, consents: [...] }
 *
 * Conta do servidor: o mesmo formato, mais { cloud: true, id }. Senha e sessão ficam no Supabase Auth.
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
const CLOUD_USER = 'realure.cloudUser';   // cópia da conta do servidor, para abrir rápido e funcionar sem internet

export function StoreProvider({ children }) {
  const [email, setEmail] = useState(() => read(SESSION, null));      // conta local (demonstração)
  const [users, setUsers] = useState(() => read(USERS, {}));
  const [cloudUser, setCloudUser] = useState(() => read(CLOUD_USER, null));
  const [data, setData] = useState(() => { const cu = read(CLOUD_USER, null); const m = cu?.email || read(SESSION, null); return m ? read(dataKey(m), {}) : {}; });
  const [ready, setReady] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const pushed = useRef({});      // última versão de cada assunto enviada ao servidor
  const pushTimer = useRef(null);

  const user = cloudUser || (email ? users[email] || null : null);
  const mail = user?.email;

  const showToast = useCallback((msg) => {
    clearTimeout(toastTimer.current);
    setToast(msg);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  /* Cópia local dos dados (as duas versões: demonstração e conta do servidor) */
  useEffect(() => {
    if (mail && !write(dataKey(mail), data)) showToast('Sem espaço no aparelho para salvar. Apague arquivos antigos.');
  }, [mail, data]); // eslint-disable-line

  /* Conta do servidor: envia ao Supabase os assuntos que mudaram (agrupando alterações em 0,8 s) */
  useEffect(() => {
    if (!cloudUser || !ready) return;
    clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(async () => {
      const { pushState, mirrorLabs } = await import('./cloud.js');
      for (const [k, v] of Object.entries(data)) {
        if (pushed.current[k] === v || !/^[a-zA-Z]{1,40}$/.test(k)) continue;
        try {
          await pushState(cloudUser.id, k, v);
          pushed.current[k] = v;
          if (k === 'labs') {
            const { ANALYTE } = await import('./clinical.js');
            await mirrorLabs(cloudUser.id, v, (a) => ANALYTE[a]?.unit || '');
          }
        } catch { /* sem internet: tenta de novo na próxima alteração */ }
      }
    }, 800);
  }, [data, cloudUser, ready]);

  /* Abre a conta do servidor: perfil + dados das telas (o servidor vale mais que a cópia local) */
  const openCloud = useCallback(async (authUser) => {
    const { loadAccount, pullState } = await import('./cloud.js');
    const { setFileOwner } = await import('./files.js');
    const [account, state] = await Promise.all([loadAccount(authUser), pullState(authUser.id)]);
    const cached = read(dataKey(account.email), {});
    const merged = { ...cached, ...state };
    pushed.current = { ...state };
    setFileOwner(account.id);
    write(CLOUD_USER, account);
    localStorage.removeItem(SESSION);
    setEmail(null);
    setData(merged);
    setCloudUser(account);
  }, []);

  useEffect(() => {
    let alive = true;
    import('./cloud.js').then(async ({ sb, recoveryPending }) => {
      sb.auth.onAuthStateChange((event) => {
        if (event === 'PASSWORD_RECOVERY') setRecovery(true);
        if (event === 'SIGNED_OUT') { localStorage.removeItem(CLOUD_USER); setCloudUser(null); }
      });
      try {
        const { data: { session } } = await sb.auth.getSession();
        if (/[?&]code=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
        const rec = (await import('./cloud.js')).recoveryPending;
        if (session && alive) { await openCloud(session.user); if (rec || recoveryPending) setRecovery(true); }
        else if (!session && read(CLOUD_USER, null)) { localStorage.removeItem(CLOUD_USER); setCloudUser(null); }
      } catch { /* sem internet: segue com a cópia local da conta */ }
      if (alive) setReady(true);
    }).catch(() => setReady(true));
    return () => { alive = false; };
  }, [openCloud]);

  const startLocal = (m, allUsers) => {
    write(SESSION, m);
    setUsers(allUsers);
    setData(read(dataKey(m), {}));
    setEmail(m);
    location.hash = '#/';
  };

  const signup = useCallback(async ({ name, email: rawEmail, password, role, pro, consent }) => {
    const { sb, friendly } = await import('./cloud.js');
    const meta = { full_name: name.trim(), role, consent_version: CONSENT_VERSION,
      ...(role === 'paciente' ? { consent_dados_saude: !!consent } : { title: pro.title, council: pro.council, council_number: pro.number, council_uf: pro.uf, specialty: pro.specialty }) };
    const { data: res, error } = await sb.auth.signUp({ email: normEmail(rawEmail), password, options: { data: meta, emailRedirectTo: location.origin + location.pathname } });
    if (error) throw new Error(friendly(error));
    if (res.user && res.user.identities && res.user.identities.length === 0) throw new Error('Já existe uma conta com esse e-mail. Use "Entrar".');
    if (!res.session) return { confirm: true };
    await openCloud(res.user);
    location.hash = '#/';
    return {};
  }, [openCloud]);

  const login = useCallback(async ({ email: rawEmail, password }) => {
    const m = normEmail(rawEmail);
    const { sb, friendly } = await import('./cloud.js');
    const { data: res, error } = await sb.auth.signInWithPassword({ email: m, password });
    if (!error) { await openCloud(res.user); location.hash = '#/'; return; }
    // contas de teste da versão 0.2, criadas só neste aparelho
    const all = read(USERS, {});
    const u = all[m];
    if (u && !u.demo && (await hashPassword(password, u.salt)) === u.hash) return startLocal(m, all);
    throw new Error(friendly(error));
  }, [openCloud]);

  const loginDemo = useCallback((which) => {
    const all = read(USERS, {});
    const seed = which === 'pro' ? DEMO_PRO : DEMO_PATIENT;
    // as duas contas de demonstração existem juntas: a paciente Ana aparece na carteira do Dr. Frederico
    for (const d of [DEMO_PATIENT, DEMO_PRO]) if (!all[d.email]) all[d.email] = DEMO_SEED[d.email];
    write(USERS, all);
    startLocal(seed.email, all);
  }, []);

  const clearSession = () => {
    localStorage.removeItem(SESSION);
    localStorage.removeItem(CLOUD_USER);
    import('./files.js').then((f) => f.setFileOwner(null));
    pushed.current = {};
    setCloudUser(null);
    setEmail(null);
    setData({});
    location.hash = '#/';
  };

  const logout = useCallback(async () => {
    if (cloudUser) {
      const { sb } = await import('./cloud.js');
      await sb.auth.signOut().catch(() => {});
    }
    clearSession();
  }, [cloudUser]); // eslint-disable-line

  const updateUser = useCallback((patch) => {
    if (cloudUser) {
      const prev = cloudUser;
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      setCloudUser(next);
      import('./cloud.js').then(({ saveAccount, friendly }) => saveAccount(prev, { ...next }).then((saved) => {
        setCloudUser(saved); write(CLOUD_USER, saved);
      }).catch((err) => { setCloudUser(prev); showToast('Não foi possível salvar: ' + friendly(err)); }));
      return;
    }
    const all = read(USERS, {});
    if (!all[email]) return;
    all[email] = typeof patch === 'function' ? patch(all[email]) : { ...all[email], ...patch };
    write(USERS, all);
    setUsers(all);
  }, [email, cloudUser, showToast]);

  const resetData = useCallback(() => { setData({}); }, []);

  /* LGPD (art. 18, VI): eliminação da conta e dos dados */
  const deleteAccount = useCallback(async () => {
    if (cloudUser) {
      const { deleteMyAccount, friendly } = await import('./cloud.js');
      try { await deleteMyAccount(cloudUser.id); } catch (err) { showToast(friendly(err)); return false; }
      localStorage.removeItem(dataKey(cloudUser.email));
      clearSession();
      return true;
    }
    const all = read(USERS, {});
    delete all[email];
    write(USERS, all);
    localStorage.removeItem(dataKey(email));
    localStorage.removeItem('realure.access.' + email);
    setUsers(all);
    clearSession();
    return true;
  }, [email, cloudUser, showToast]); // eslint-disable-line

  const resetPassword = useCallback(async (rawEmail) => {
    const { sb, friendly } = await import('./cloud.js');
    const { error } = await sb.auth.resetPasswordForEmail(normEmail(rawEmail), { redirectTo: location.origin + location.pathname });
    if (error) throw new Error(friendly(error));
  }, []);

  const setNewPassword = useCallback(async (password) => {
    const { sb, friendly } = await import('./cloud.js');
    const { data: res, error } = await sb.auth.updateUser({ password });
    if (error) throw new Error(friendly(error));
    setRecovery(false);
    (await import('./cloud.js')).clearRecovery();
    await openCloud(res.user);
    location.hash = '#/';
  }, [openCloud]);

  const setScreen = useCallback((key, patch) => {
    setData((d) => {
      const cur = d[key] || {};
      const next = typeof patch === 'function' ? patch(cur) : { ...cur, ...patch };
      return { ...d, [key]: next };
    });
  }, []);

  const value = useMemo(() => ({ user, users, data, ready, recovery, signup, login, loginDemo, logout, updateUser, resetData, deleteAccount, resetPassword, setNewPassword, setScreen, toast, showToast }),
    [user, users, data, ready, recovery, signup, login, loginDemo, logout, updateUser, resetData, deleteAccount, resetPassword, setNewPassword, setScreen, toast, showToast]);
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
