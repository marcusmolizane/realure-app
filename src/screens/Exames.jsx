import { useMemo, useRef, useState } from 'react';
import { useScreen, useStore, todayKey } from '../store.jsx';
import { Field, FileImg, Icon, Sheet, Top } from '../components/ui.jsx';
import { HealthTabs } from './Saude.jsx';
import { ANALYTE, ANALYTES, ANALYTE_GROUPS, fmtDate, fmtDateShort, fmtVal, labSeries, labStatus } from '../clinical.js';
import { compressImage, deleteFile, getFile, newId, putFile } from '../files.js';
import { aiAvailable, readExam } from '../ai.js';

const clampPct = (x) => Math.max(2, Math.min(98, x));
const STATUS = { low: 'Abaixo', high: 'Acima', ok: 'Na faixa' };
const SOURCE = { clinica: 'Laboratório da clínica', manual: 'Lançado por você', ia: 'Lido pelo Light' };
// Aceita "5,4", "6.200" (milhar) e "6200"
const parseNum = (s) => {
  const t = String(s).trim().replace(/\s/g, '');
  if (!t) return NaN;
  if (t.includes(',')) return Number(t.replace(/\./g, '').replace(',', '.'));
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ''));
  return Number(t);
};

/* Faixa de referência com o valor marcado */
function RangeBar({ a, value }) {
  const [s0, s1] = a.scale;
  const span = s1 - s0;
  const warn = labStatus(a.id, value) !== 'ok';
  const lo = Math.max(a.ref[0], s0), hi = Math.min(a.ref[1], s1);
  return (
    <div aria-hidden="true" style={{ position: 'relative', height: 8, borderRadius: 4, background: 'var(--line-soft)' }}>
      <div style={{ position: 'absolute', top: 0, height: 8, borderRadius: 4, left: ((lo - s0) / span) * 100 + '%', width: ((hi - lo) / span) * 100 + '%', background: '#D9CC85' }} />
      <div style={{ position: 'absolute', top: -3, width: 14, height: 14, marginLeft: -7, borderRadius: 7, left: clampPct(((value - s0) / span) * 100) + '%', background: warn ? '#B8740F' : '#3A3620', border: '2px solid #fff', boxShadow: `0 0 0 1px ${warn ? '#B8740F' : '#3A3620'}` }} />
    </div>
  );
}

/* Gráfico de evolução de um indicador, com a faixa de referência sombreada */
export function TrendChart({ a, points, height = 150 }) {
  const W = 318, H = height, P = 18;
  const vals = points.map((p) => p.value);
  const lo = Math.min(a.scale[0], ...vals), hi = Math.max(a.scale[1], ...vals);
  const y = (v) => H - 22 - ((v - lo) / (hi - lo)) * (H - 40);
  const x = (i) => (points.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (points.length - 1));
  const r0 = y(Math.min(a.ref[1], hi)), r1 = y(Math.max(a.ref[0], lo));
  return (
    <svg role="img" aria-label={`${a.name}: ${points.map((p) => `${fmtVal(p.value)} em ${fmtDate(p.date)}`).join('; ')}`} width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ display: 'block' }}>
      <rect x={P} y={r0} width={W - 2 * P} height={Math.max(0, r1 - r0)} fill="#F3E6A6" opacity="0.6" />
      <polyline points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} fill="none" stroke="#5B5638" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      {points.map((p, i) => {
        const warn = labStatus(a.id, p.value) !== 'ok';
        return <g key={i}><circle cx={x(i)} cy={y(p.value)} r="5" fill={warn ? '#B8740F' : '#3A3620'} stroke="#fff" strokeWidth="2" />
          <text x={x(i)} y={y(p.value) - 10} textAnchor="middle" fontSize="11" fontWeight="600" fill="#161512">{fmtVal(p.value)}</text>
          <text x={x(i)} y={H - 4} textAnchor="middle" fontSize="10" fill="#5B5638">{fmtDateShort(p.date)}/{p.date.slice(2, 4)}</text></g>;
      })}
    </svg>
  );
}

/* Formulário para lançar (ou conferir o que o Light leu) */
function ResultsForm({ initial, onSave, onClose, title }) {
  const [date, setDate] = useState(initial.date || todayKey());
  const [vals, setVals] = useState(initial.values || {});
  const [extra, setExtra] = useState(initial.unmatched || []);
  const [err, setErr] = useState('');
  const save = () => {
    const results = [];
    for (const [id, raw] of Object.entries(vals)) {
      if (String(raw).trim() === '') continue;
      const v = parseNum(raw);
      if (!Number.isFinite(v)) return setErr(`Valor inválido em ${ANALYTE[id].name}.`);
      results.push({ analyte: id, value: v });
    }
    if (!results.length) return setErr('Preencha pelo menos um resultado.');
    if (!date || date > todayKey()) return setErr('Informe a data da coleta.');
    onSave(date, results);
  };
  return (
    <Sheet title={title} onClose={onClose}>
      <Field id="r-date" label="Data da coleta"><input id="r-date" type="date" className="input" max={todayKey()} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      {initial.note && <p className="note" style={{ background: 'var(--butter)', padding: 12, borderRadius: 12, color: 'var(--ink)' }}>{initial.note}</p>}
      {ANALYTE_GROUPS.map((g) => (
        <div key={g} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="eyebrow">{g}</span>
          {ANALYTES.filter((a) => a.group === g).map((a) => (
            <label key={a.id} className="between" style={{ gap: 10 }}>
              <span style={{ fontSize: 14, flex: 1 }}>{a.name}</span>
              <input className="input" inputMode="decimal" aria-label={`${a.name} em ${a.unit}`} style={{ width: 96, minHeight: 40, textAlign: 'right' }} value={vals[a.id] ?? ''} onChange={(e) => setVals({ ...vals, [a.id]: e.target.value })} />
              <span className="small muted" style={{ width: 54 }}>{a.unit}</span>
            </label>
          ))}
        </div>
      ))}
      {extra.length > 0 && (
        <div className="card" style={{ background: 'var(--cream)', gap: 6 }}>
          <span className="eyebrow">Também no laudo (ainda sem gráfico no app)</span>
          {extra.map((r, i) => <span key={i} className="small">{r.name}: {r.value} {r.unit}</span>)}
          <button type="button" className="btn sm ghost" onClick={() => setExtra([])}>Ok</button>
        </div>
      )}
      {err && <p className="error" role="alert">{err}</p>}
      <button type="button" className="btn lg block" onClick={save}>Salvar resultados</button>
    </Sheet>
  );
}

export default function Exames() {
  const { user, showToast } = useStore();
  const [labs, setLabs] = useScreen('labs');
  const [tab, setTab] = useState('resultados');
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(null);
  const [preview, setPreview] = useState(null);
  const fileRef = useRef(null);
  const docs = labs.docs || [];

  const series = useMemo(() => labSeries(labs, { demo: !!user.demo }), [labs, user.demo]);
  const ids = ANALYTES.map((a) => a.id).filter((id) => series[id]);
  const lastDate = ids.reduce((m, id) => { const d = series[id].at(-1).date; return d > m ? d : m; }, '');
  const latest = ids.map((id) => series[id].at(-1));
  const counts = latest.reduce((c, r) => { c[labStatus(r.analyte, r.value)]++; return c; }, { ok: 0, low: 0, high: 0 });

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const isPdf = file.type === 'application/pdf';
    if (!isPdf && !file.type.startsWith('image/')) return showToast('Envie um PDF ou uma foto do laudo.');
    if (file.size > 15 * 1024 * 1024) return showToast('Arquivo maior que 15 MB.');
    try {
      const blob = isPdf ? file : await compressImage(file, 2000, 0.85);
      const fileId = await putFile(blob);
      const doc = { id: newId(), fileId, name: file.name || 'Exame', kind: isPdf ? 'pdf' : 'img', size: blob.size, uploadedAt: new Date().toISOString(), status: 'pendente' };
      setLabs((l) => ({ ...l, docs: [doc, ...(l.docs || [])] }));
      setTab('documentos');
      showToast(user.cloud ? 'Exame guardado na sua conta.' : 'Exame guardado neste aparelho.');
    } catch (err) { showToast(err.message || 'Não foi possível guardar o arquivo.'); }
  };

  const saveResults = (docId, source) => (date, results) => {
    setLabs((l) => ({
      ...l,
      results: [...(l.results || []).filter((r) => !(docId && r.docId === docId)), ...results.map((r) => ({ id: newId(), ...r, date, source, docId: docId || null }))],
      docs: (l.docs || []).map((d) => (d.id === docId ? { ...d, status: 'lido', collectedAt: date, count: results.length } : d)),
    }));
    setForm(null);
    setTab('resultados');
    showToast(`${results.length} resultado${results.length > 1 ? 's' : ''} salvo${results.length > 1 ? 's' : ''}. Veja a evolução em cada indicador.`);
  };

  const readWithLight = async (doc) => {
    if (!aiAvailable) {
      setForm({ docId: doc.id, source: 'manual', title: 'Lançar resultados', initial: { note: 'A leitura automática pelo Light ainda está sendo ligada. Por enquanto, copie os valores do laudo aqui.' } });
      return;
    }
    setBusy(doc.id);
    try {
      const out = await readExam(await getFile(doc.fileId));
      const values = {}, unmatched = [];
      for (const r of out.results || []) (r.analyte && ANALYTE[r.analyte] ? (values[r.analyte] = String(r.value).replace('.', ',')) : unmatched.push(r));
      setForm({ docId: doc.id, source: 'ia', title: 'Confira a leitura', initial: { date: out.collectedAt || todayKey(), values, unmatched, note: `O Light leu ${Object.keys(values).length} resultado(s)${out.lab ? ' do ' + out.lab : ''}. Confira cada valor com o laudo antes de salvar.${(out.warnings || []).length ? ' Atenção: ' + out.warnings.join(' ') : ''}` } });
    } catch (err) { showToast(err.message); } finally { setBusy(null); }
  };

  const removeDoc = async (doc) => {
    await deleteFile(doc.fileId).catch(() => {});
    setLabs((l) => ({ ...l, docs: (l.docs || []).filter((d) => d.id !== doc.id), results: (l.results || []).filter((r) => r.docId !== doc.id) }));
    setPreview(null);
    showToast('Exame e resultados ligados a ele foram apagados.');
  };
  const openDoc = async (doc) => {
    const blob = await getFile(doc.fileId);
    if (!blob) return showToast('Arquivo não encontrado.');
    if (doc.kind === 'pdf') { const u = URL.createObjectURL(blob); window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 60000); }
    else setPreview(doc);
  };

  const a = open && ANALYTE[open];
  return (
    <div className="screen">
      <Top eyebrow="Pilar Body" title="Seus exames"><HealthTabs current="#/exames" /></Top>
      <main className="scroll">
        <section aria-label="Última coleta" className="card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span className="muted" style={{ fontSize: 13 }}>Última coleta</span>
            <span className="serif" style={{ fontSize: 26 }}>{lastDate ? new Date(lastDate + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}</span>
            <span className="muted" style={{ fontSize: 13 }}>{ids.length} indicadores acompanhados</span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="pill" style={{ fontSize: 13, padding: '6px 10px' }}>{counts.ok} na faixa</span>
            {counts.low > 0 && <span className="pill peach" style={{ fontSize: 13, padding: '6px 10px' }}>{counts.low} abaixo</span>}
            {counts.high > 0 && <span className="pill peach" style={{ fontSize: 13, padding: '6px 10px' }}>{counts.high} acima</span>}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn flex1" onClick={() => fileRef.current?.click()}><Icon.upload />Enviar exame</button>
            <button type="button" className="btn ghost flex1" onClick={() => setForm({ source: 'manual', title: 'Lançar resultados', initial: {} })}><Icon.plus />Lançar</button>
          </div>
          <input ref={fileRef} type="file" accept="application/pdf,image/*" hidden onChange={onFile} />
        </section>

        <div role="tablist" aria-label="Exames" className="seg" style={{ gridTemplateColumns: '1fr 1fr' }}>
          {[['resultados', 'Resultados'], ['documentos', `Laudos${docs.length ? ` (${docs.length})` : ''}`]].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>

        {tab === 'resultados' ? ANALYTE_GROUPS.map((g) => {
          const items = ANALYTES.filter((x) => x.group === g && series[x.id]);
          if (!items.length) return null;
          return (
            <section key={g} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h2 className="h2">{g}</h2>
              <div className="card list">
                {items.map((x) => {
                  const list = series[x.id], last = list.at(-1), prev = list.at(-2);
                  const st = labStatus(x.id, last.value);
                  return (
                    <button key={x.id} type="button" className="sep-row" onClick={() => setOpen(x.id)} aria-label={`${x.name}: ${fmtVal(last.value)} ${x.unit}, ${STATUS[st]}. Ver evolução`}
                      style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 0', background: 'none', border: 'none', borderTop: '1px solid var(--line-soft)', textAlign: 'left', width: '100%', font: 'inherit', color: 'inherit' }}>
                      <div className="between" style={{ alignItems: 'baseline', width: '100%' }}>
                        <span style={{ fontSize: 15, fontWeight: 500 }}>{x.name}</span>
                        <span style={{ fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap' }}>{fmtVal(last.value)} <span className="muted" style={{ fontSize: 12, fontWeight: 500 }}>{x.unit}</span></span>
                      </div>
                      <div style={{ width: '100%' }}><RangeBar a={x} value={last.value} /></div>
                      <div className="between" style={{ width: '100%' }}>
                        <span className="small muted">Ref.: {x.refText}{prev ? ` · antes ${fmtVal(prev.value)}` : ''} · {list.length} medida{list.length > 1 ? 's' : ''}</span>
                        <span className={'pill' + (st !== 'ok' ? ' peach' : '')} style={{ padding: '3px 8px' }}>{STATUS[st]}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        }) : (
          <section aria-label="Laudos enviados" className="card list">
            {!docs.length && <p className="note" style={{ padding: '8px 0' }}>Nenhum laudo enviado ainda. Toque em “Enviar exame” para guardar um PDF ou uma foto do resultado.</p>}
            {docs.map((d) => (
              <div key={d.id} className="file-tile">
                <button type="button" className="thumb" style={{ border: 'none', padding: 0 }} onClick={() => openDoc(d)} aria-label={'Abrir ' + d.name}>{d.kind === 'pdf' ? 'PDF' : <FileImg id={d.fileId} />}</button>
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
                  <span className="small muted">{d.status === 'lido' ? `${d.count} resultados · coleta ${fmtDate(d.collectedAt)}` : `Enviado em ${new Date(d.uploadedAt).toLocaleDateString('pt-BR')} · aguardando leitura`}</span>
                </div>
                {d.status === 'lido'
                  ? <button type="button" className="btn sm ghost" onClick={() => removeDoc(d)} aria-label={'Apagar ' + d.name}><Icon.trash /></button>
                  : <button type="button" className="btn sm" disabled={busy === d.id} onClick={() => readWithLight(d)}>{busy === d.id ? 'Lendo…' : aiAvailable ? 'Ler com Light' : 'Lançar'}</button>}
              </div>
            ))}
          </section>
        )}

        <p className="note">Faixas de referência variam por laboratório e por pessoa. A interpretação dos resultados é sempre feita com sua equipe Realure.</p>
      </main>

      {a && (
        <Sheet title={a.name} onClose={() => setOpen(null)}>
          <span className="muted" style={{ fontSize: 13 }}>{a.group} · referência {a.refText} {a.unit}</span>
          <div className="card" style={{ padding: 12 }}><TrendChart a={a} points={series[a.id]} /></div>
          <div className="list">
            {[...series[a.id]].reverse().map((r) => {
              const st = labStatus(a.id, r.value);
              return (
                <div key={r.id} className="kv">
                  <span className="k">{fmtDate(r.date)} · {SOURCE[r.source] || r.source}</span>
                  <span className="v">{fmtVal(r.value)} {a.unit} <span className={'pill' + (st !== 'ok' ? ' peach' : '')} style={{ padding: '2px 6px', marginLeft: 4 }}>{STATUS[st]}</span></span>
                </div>
              );
            })}
          </div>
          {series[a.id].some((r) => r.source === 'manual') && (
            <button type="button" className="btn sm ghost" onClick={() => { const last = [...series[a.id]].reverse().find((r) => r.source === 'manual'); setLabs((l) => ({ ...l, results: (l.results || []).filter((r) => r.id !== last.id) })); showToast('Último lançamento manual apagado.'); }}>Apagar meu último lançamento</button>
          )}
        </Sheet>
      )}
      {form && <ResultsForm title={form.title} initial={form.initial} onClose={() => setForm(null)} onSave={saveResults(form.docId, form.source)} />}
      {preview && (
        <Sheet title={preview.name} onClose={() => setPreview(null)}>
          <div style={{ borderRadius: 16, overflow: 'hidden', background: 'var(--beige)' }}><FileImg id={preview.fileId} style={{ height: 'auto', objectFit: 'contain' }} /></div>
          <button type="button" className="btn ghost" onClick={() => removeDoc(preview)}><Icon.trash />Apagar laudo</button>
        </Sheet>
      )}
    </div>
  );
}
