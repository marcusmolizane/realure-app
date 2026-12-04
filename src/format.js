// Máscaras e validações de campos brasileiros.
const digits = (s) => (s || '').replace(/\D/g, '');

export function maskDate(v) {
  const d = digits(v).slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return d.slice(0, 2) + '/' + d.slice(2);
  return d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4);
}
export function validBirth(v) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v || '');
  if (!m) return false;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  if (d.getDate() !== +m[1] || d.getMonth() !== +m[2] - 1) return false;
  const now = new Date();
  return d < now && now.getFullYear() - d.getFullYear() < 120;
}
export function ageFrom(v) {
  if (!validBirth(v)) return null;
  const [dd, mm, yy] = v.split('/').map(Number);
  const n = new Date();
  let a = n.getFullYear() - yy;
  if (n.getMonth() + 1 < mm || (n.getMonth() + 1 === mm && n.getDate() < dd)) a--;
  return a;
}

export function maskCPF(v) {
  const d = digits(v).slice(0, 11);
  return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
}
export function validCPF(v) {
  const c = digits(v);
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  const dv = (n) => { let s = 0; for (let i = 0; i < n; i++) s += +c[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === +c[9] && dv(10) === +c[10];
}
/* Na tela, o CPF aparece mascarado (LGPD: minimização na exibição) */
export const hideCPF = (v) => (String(v || '').startsWith('•') ? v : validCPF(v) ? '•••.•••.' + maskCPF(v).slice(8) : '');

export function maskPhone(v) {
  const d = digits(v).slice(0, 11);
  if (d.length <= 2) return d.length ? '(' + d : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
export const validPhone = (v) => { const d = digits(v); return (d.length === 10 || d.length === 11) && +d.slice(0, 2) >= 11; };

export function maskHeight(v) {
  const d = digits(v).slice(0, 3);
  return d.length > 1 ? d[0] + ',' + d.slice(1) : d;
}
export const BLOOD_TYPES = ['A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−', 'Não sei'];
export const COUNCILS = ['CRM', 'CRN', 'CRP', 'CREF', 'COREN', 'CREFITO', 'Outro'];
export const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
