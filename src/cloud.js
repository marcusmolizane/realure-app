// Servidor (Supabase): login, perfil, dados das telas, arquivos, equipe e carteira.
// A chave abaixo é a "publishable": pública por natureza. Quem decide o que cada pessoa lê ou grava
// é o banco (RLS, ver supabase/migrations). Nenhuma chave secreta fica no app.
import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://wutjrqmquuvueumvoooe.supabase.co';
const SUPABASE_KEY = 'sb_publishable_z2P2GpmHVh1NU1kj6WY4PQ_TqVtQEq-';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'realure.auth' },
});

/* Link de "esqueci minha senha": o evento chega enquanto o cliente inicia, antes das telas */
export let recoveryPending = false;
sb.auth.onAuthStateChange((event) => { if (event === 'PASSWORD_RECOVERY') recoveryPending = true; });
export const clearRecovery = () => { recoveryPending = false; };

/* Mensagens do servidor em português */
export function friendly(err) {
  const m = (err?.message || String(err || '')).toLowerCase();
  if (m.includes('invalid login')) return 'E-mail ou senha incorretos.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Já existe uma conta com esse e-mail. Use "Entrar".';
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  if (m.includes('weak') || m.includes('password should')) return 'Senha fraca. Use pelo menos 8 caracteres, misturando letras e números.';
  if (m.includes('failed to fetch') || m.includes('network')) return 'Sem conexão com o servidor. Verifique a internet.';
  if (m.includes('same_password') || m.includes('different from the old')) return 'A nova senha precisa ser diferente da atual.';
  return err?.message || 'Algo deu errado. Tente de novo.';
}
const must = ({ data, error }) => { if (error) throw error; return data; };

const isoToBR = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '');
const brToISO = (br) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br || ''); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
const num = (v) => { const n = parseFloat(String(v || '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const str = (v) => (v == null || String(v).trim() === '' ? null : String(v).trim());

/* ───────────── Conta: servidor ↔ formato usado pelas telas */
export async function loadAccount(authUser) {
  const id = authUser.id;
  const [profile, health, pro, consents] = await Promise.all([
    sb.from('profiles').select('*').eq('id', id).single().then(must),
    sb.from('health_profiles').select('*').eq('patient_id', id).maybeSingle().then(must),
    sb.from('professionals').select('*').eq('id', id).maybeSingle().then(must),
    sb.from('consents').select('type, version, granted, at').eq('user_id', id).order('at').then(must),
  ]);
  let photo = null;
  if (profile.photo_path) {
    const { data: blob } = await sb.storage.from('avatars').download(profile.photo_path);
    if (blob) photo = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
  }
  return {
    cloud: true, id, email: authUser.email, name: profile.full_name, role: profile.role, createdAt: profile.created_at, photo,
    profile: { birth: isoToBR(profile.birth_date), cpf: profile.cpf_tail ? '•••.•••.' + profile.cpf_tail.slice(0, 3) + '-' + profile.cpf_tail.slice(3) : '',
      phone: profile.phone || '', city: profile.city || '', job: profile.occupation || '' },
    health: health ? { height: health.height_m ? String(health.height_m).replace('.', ',') : '', blood: health.blood_type || '', allergies: health.allergies || '',
      conditions: health.conditions || '', insurance: health.insurance || '' } : {},
    emergency: health ? { name: health.emergency_name || '', relation: health.emergency_relation || '', phone: health.emergency_phone || '' } : {},
    ...(pro ? { pro: { title: pro.title || '', council: pro.council, number: pro.council_number, uf: pro.council_uf, specialty: pro.specialty || '', verified: !!pro.verified_at } } : {}),
    consents,
  };
}

const PHONE_RE = /^\(\d{2}\) \d{4,5}-\d{4}$/;
const same = (a, b, keys) => keys.every((k) => (a || {})[k] === (b || {})[k]);

/* Grava no servidor só o que mudou */
export async function saveAccount(prev, next) {
  const id = next.id;
  const jobs = [];
  if (prev.name !== next.name || !same(prev.profile, next.profile, ['birth', 'phone', 'city', 'job'])) {
    const p = next.profile || {};
    jobs.push(sb.from('profiles').update({ full_name: next.name, birth_date: brToISO(p.birth), phone: PHONE_RE.test(p.phone || '') ? p.phone : null,
      city: str(p.city), occupation: str(p.job), updated_at: new Date().toISOString() }).eq('id', id).then(must));
  }
  const cpf = next.profile?.cpf || '';
  if (cpf !== (prev.profile?.cpf || '') && /^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(cpf)) {
    jobs.push(sb.rpc('set_cpf', { p_cpf: cpf }).then(must));
    next.profile = { ...next.profile, cpf: '•••.•••.' + cpf.slice(8) };   // o número inteiro não fica no aparelho
  }
  if (!same(prev.health, next.health, ['height', 'blood', 'allergies', 'conditions', 'insurance']) || !same(prev.emergency, next.emergency, ['name', 'relation', 'phone'])) {
    const h = next.health || {}, e = next.emergency || {};
    jobs.push(sb.from('health_profiles').upsert({ patient_id: id, height_m: num(h.height), blood_type: str(h.blood), allergies: str(h.allergies), conditions: str(h.conditions),
      insurance: str(h.insurance), emergency_name: str(e.name), emergency_relation: str(e.relation), emergency_phone: str(e.phone), updated_at: new Date().toISOString() }).then(must));
  }
  if (next.pro && !same(prev.pro, next.pro, ['title', 'specialty'])) {
    jobs.push(sb.from('professionals').update({ title: str(next.pro.title), specialty: str(next.pro.specialty) }).eq('id', id).then(must));
  }
  const newConsents = (next.consents || []).slice((prev.consents || []).length);
  if (newConsents.length) jobs.push(sb.from('consents').insert(newConsents.map((c) => ({ user_id: id, type: c.type, version: c.version, granted: c.granted }))).then(must));
  if (prev.photo !== next.photo) {
    if (next.photo) {
      const blob = await (await fetch(next.photo)).blob();
      const path = `${id}/avatar.jpg`;
      jobs.push(sb.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg' }).then(must)
        .then(() => sb.from('profiles').update({ photo_path: path }).eq('id', id).then(must)));
    } else {
      jobs.push(sb.storage.from('avatars').remove([`${id}/avatar.jpg`]).then(() => sb.from('profiles').update({ photo_path: null }).eq('id', id).then(must)));
    }
  }
  await Promise.all(jobs);
  return next;
}

/* ───────────── Dados das telas (água, humor, treinos…): uma linha por assunto em app_state */
export async function pullState(uid) {
  const rows = await sb.from('app_state').select('key, data').eq('user_id', uid).then(must);
  return Object.fromEntries(rows.map((r) => [r.key, r.data]));
}
export async function pushState(uid, key, data) {
  await sb.from('app_state').upsert({ user_id: uid, key, data, updated_at: new Date().toISOString() }).then(must);
}

/* Resultados de exames lançados no app também vão para a tabela clínica (a equipe e a clínica consultam por indicador) */
const ANALYTE_IDS = new Set(['hb', 'ht', 'leuco', 'plaq', 'glic', 'hba1c', 'insul', 'ct', 'hdl', 'ldl', 'tg', 'tsh', 'vitd', 'b12', 'ferr', 'pcr']);
export async function mirrorLabs(uid, labs, unitOf) {
  const rows = ((labs && labs.results) || []).filter((r) => ANALYTE_IDS.has(r.analyte) && Number.isFinite(r.value) && r.id)
    .map((r) => ({ patient_id: uid, client_id: r.id, analyte_id: r.analyte, value: r.value, unit: unitOf(r.analyte), collected_at: r.date, source: r.source === 'ia' ? 'ia' : 'manual' }));
  const current = await sb.from('lab_results').select('client_id').eq('patient_id', uid).not('client_id', 'is', null).then(must);
  const keep = new Set(rows.map((r) => r.client_id));
  const gone = current.map((r) => r.client_id).filter((c) => !keep.has(c));
  if (gone.length) await sb.from('lab_results').delete().eq('patient_id', uid).in('client_id', gone).then(must);
  if (rows.length) await sb.from('lab_results').upsert(rows, { onConflict: 'patient_id,client_id' }).then(must);
}

/* ───────────── Arquivos (laudos e fotos): armazenamento privado, pasta = id do paciente */
export const uploadFile = (uid, bucket, id, blob) => sb.storage.from(bucket).upload(`${uid}/${id}`, blob, { upsert: true, contentType: blob.type || 'application/octet-stream' }).then(must);
export async function downloadFile(uid, id) {
  for (const bucket of ['exams', 'body-photos']) {
    const { data } = await sb.storage.from(bucket).download(`${uid}/${id}`);
    if (data) return data;
  }
  return null;
}
export async function removeFile(uid, id) {
  await Promise.all(['exams', 'body-photos'].map((b) => sb.storage.from(b).remove([`${uid}/${id}`])));
}
async function removeAllFiles(uid) {
  for (const bucket of ['exams', 'body-photos', 'avatars']) {
    const list = await sb.storage.from(bucket).list(uid, { limit: 1000 }).then((r) => r.data || []);
    if (list.length) await sb.storage.from(bucket).remove(list.map((f) => `${uid}/${f.name}`));
  }
}

/* ───────────── Equipe do paciente */
export const findProfessional = (council, number, uf) => sb.rpc('find_professional', { p_council: council, p_number: number, p_uf: uf }).then(must);
export const myTeam = () => sb.rpc('my_team').then(must);
export const addToTeam = (uid, proId) => sb.from('care_team').insert({ patient_id: uid, professional_id: proId }).then(must);
export const removeFromTeam = (uid, proId) => sb.from('care_team').delete().eq('patient_id', uid).eq('professional_id', proId).then(must);

/* ───────────── Carteira do profissional: só pacientes vinculados e com consentimento ativo (o banco filtra) */
const CLINICAL_KEYS = ['water', 'mood', 'medsToday', 'labs', 'exercicios', 'agenda', 'bodyPhotos', 'scoreLog'];
export async function loadPatients(proId) {
  const links = await sb.from('care_team').select('patient_id, started_at').eq('professional_id', proId).is('ended_at', null).then(must);
  const ids = links.map((l) => l.patient_id);
  if (!ids.length) return [];
  const [profiles, states] = await Promise.all([
    sb.from('profiles').select('id, full_name, birth_date, created_at').in('id', ids).then(must),
    sb.from('app_state').select('user_id, key, data').in('user_id', ids).in('key', CLINICAL_KEYS).then(must),
  ]);
  return profiles.map((p) => ({
    id: p.id, name: p.full_name, birth: isoToBR(p.birth_date), since: links.find((l) => l.patient_id === p.id)?.started_at || p.created_at,
    data: Object.fromEntries(states.filter((s) => s.user_id === p.id).map((s) => [s.key, s.data])),
  }));
}
export const logView = (patientId, what) => sb.rpc('log_view', { p_patient: patientId, what }).then(() => {}, () => {});

/* ───────────── Privacidade */
export const myAccessLog = () => sb.rpc('my_access_log').then(must);
export async function deleteMyAccount(uid) {
  await removeAllFiles(uid).catch(() => {});
  await sb.rpc('delete_my_account').then(must);
  localStorage.removeItem('realure.auth');   // o usuário já não existe: só limpa a sessão deste aparelho
}
