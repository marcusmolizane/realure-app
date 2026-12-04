// Arquivos enviados (exames em PDF/imagem, fotos do corpo) ficam no IndexedDB do aparelho,
// que aguenta arquivos grandes (o localStorage não). Na versão com servidor, vão para o
// armazenamento privado do Supabase (bucket por paciente, acesso só com permissão).

const DB = 'realure-files';
const STORE = 'files';

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const r = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(r?.result);
    t.onerror = () => reject(t.error);
  });
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* Conta no servidor: os arquivos também vão para o armazenamento privado do Supabase; o IndexedDB vira cópia local */
let owner = null;
export const setFileOwner = (uid) => { owner = uid; };
const remote = () => import('./cloud.js');

/* bucket: 'exams' (laudos) ou 'body-photos' (fotos do corpo) */
export async function putFile(blob, bucket = 'exams') {
  const id = newId();
  await tx('readwrite', (s) => s.put(blob, id));
  if (owner) await (await remote()).uploadFile(owner, bucket, id, blob);
  return id;
}

export async function getFile(id) {
  const local = await tx('readonly', (s) => s.get(id)).catch(() => null);
  if (local || !owner) return local;
  const blob = await (await remote()).downloadFile(owner, id);
  if (blob) await tx('readwrite', (s) => s.put(blob, id)).catch(() => {});
  return blob;
}

export async function deleteFile(id) {
  await tx('readwrite', (s) => s.delete(id));
  if (owner) await (await remote()).removeFile(owner, id).catch(() => {});
}

/* Reduz uma foto para no máximo `max` px no lado maior, em JPEG. Economiza espaço e tira metadados (EXIF, como localização). */
export function compressImage(file, max = 1600, quality = 0.82, square = false) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (square) { const m = Math.min(sw, sh); sx = (sw - m) / 2; sy = (sh - m) / 2; sw = sh = m; }
      const scale = Math.min(1, max / Math.max(sw, sh));
      const c = document.createElement('canvas');
      c.width = Math.round(sw * scale); c.height = Math.round(sh * scale);
      c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('Não foi possível ler a imagem.'))), 'image/jpeg', quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Formato de imagem não suportado.')); };
    img.src = url;
  });
}

export const blobToDataURL = (blob) => new Promise((resolve) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.readAsDataURL(blob);
});
