import { useRef, useState } from 'react';
import { useScreen, useStore, todayKey } from '../store.jsx';
import { compressImage, deleteFile, newId, putFile } from '../files.js';
import { fmtDate } from '../clinical.js';
import { FileImg, Field, Icon, Sheet } from './ui.jsx';

const POSES = [['frente', 'Frente'], ['lado', 'Lado'], ['costas', 'Costas']];

/* Fotos do corpo para antes e depois. Ficam só neste aparelho (IndexedDB), sem metadados de localização. */
export default function BodyPhotos() {
  const { showToast } = useStore();
  const [s, set] = useScreen('bodyPhotos');
  const items = s.items || [];
  const [pose, setPose] = useState('frente');
  const [adding, setAdding] = useState(null);
  const [viewing, setViewing] = useState(null);
  const fileRef = useRef(null);

  const ofPose = items.filter((i) => i.pose === pose).sort((a, b) => a.date.localeCompare(b.date));
  const first = ofPose[0], last = ofPose[ofPose.length - 1];
  const dates = [...new Set(items.map((i) => i.date))].sort().reverse();

  const pick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) setAdding({ file, pose, date: todayKey() });
  };
  const save = async () => {
    try {
      const blob = await compressImage(adding.file, 1400, 0.82);
      const fileId = await putFile(blob, 'body-photos');
      set((c) => ({ ...c, items: [...(c.items || []), { id: newId(), fileId, pose: adding.pose, date: adding.date }] }));
      setPose(adding.pose);
      setAdding(null);
      showToast('Foto salva neste aparelho.');
    } catch (err) { showToast(err.message || 'Não foi possível salvar a foto.'); }
  };
  const remove = async (it) => {
    await deleteFile(it.fileId).catch(() => {});
    set((c) => ({ ...c, items: (c.items || []).filter((x) => x.id !== it.id) }));
    setViewing(null);
    showToast('Foto apagada.');
  };

  return (
    <section aria-label="Fotos do corpo" className="card" style={{ gap: 14 }}>
      <div className="between" style={{ alignItems: 'baseline' }}>
        <h2 className="h2">Antes e depois</h2>
        <span className="small muted">{items.length} foto{items.length === 1 ? '' : 's'}</span>
      </div>
      <div role="tablist" aria-label="Posição" className="seg" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
        {POSES.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={pose === k} className={pose === k ? 'on' : ''} onClick={() => setPose(k)}>{l}</button>)}
      </div>

      {ofPose.length ? (
        <div className="grid2" style={{ gap: 8 }}>
          {(ofPose.length > 1 ? [['Antes', first], ['Agora', last]] : [['Primeira foto', first]]).map(([lab, it]) => (
            <button key={it.id} type="button" onClick={() => setViewing(it)} aria-label={`${lab}: foto de ${fmtDate(it.date)}`}
              style={{ position: 'relative', aspectRatio: '3 / 4', borderRadius: 14, overflow: 'hidden', background: 'var(--beige)', border: 'none', padding: 0 }}>
              <FileImg id={it.fileId} />
              <span className="pill white" style={{ position: 'absolute', left: 8, top: 8, fontSize: 11 }}>{lab} · {fmtDate(it.date).slice(0, 5)}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="note">Tire fotos de frente, de lado e de costas, sempre com a mesma luz e roupa, a cada 30 dias. Assim a comparação fica justa.</p>
      )}

      <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}><Icon.camera />Adicionar foto</button>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />

      {dates.length > 0 && (
        <div className="list">
          {dates.map((d) => (
            <div key={d} className="file-tile">
              <span style={{ fontSize: 14, fontWeight: 600, minWidth: 82 }}>{fmtDate(d)}</span>
              <div style={{ display: 'flex', gap: 6, flex: 1 }}>
                {items.filter((i) => i.date === d).map((it) => (
                  <button key={it.id} type="button" className="thumb" style={{ border: 'none', padding: 0 }} onClick={() => setViewing(it)} aria-label={`Ver foto ${it.pose} de ${fmtDate(d)}`}><FileImg id={it.fileId} /></button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="row note" style={{ gap: 6, alignItems: 'flex-start' }}><Icon.lock />Fotos ficam só neste aparelho. Na versão com servidor, apenas você e sua equipe poderão vê-las.</p>

      {adding && (
        <Sheet title="Nova foto" onClose={() => setAdding(null)}>
          <Field id="bp-pose" label="Posição">
            <select id="bp-pose" className="input" value={adding.pose} onChange={(e) => setAdding({ ...adding, pose: e.target.value })}>{POSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </Field>
          <Field id="bp-date" label="Data da foto">
            <input id="bp-date" type="date" className="input" max={todayKey()} value={adding.date} onChange={(e) => setAdding({ ...adding, date: e.target.value || todayKey() })} />
          </Field>
          <button type="button" className="btn lg block" onClick={save}>Salvar foto</button>
        </Sheet>
      )}
      {viewing && (
        <Sheet title={`${POSES.find((p) => p[0] === viewing.pose)?.[1]} · ${fmtDate(viewing.date)}`} onClose={() => setViewing(null)}>
          <div style={{ borderRadius: 16, overflow: 'hidden', background: 'var(--beige)' }}><FileImg id={viewing.fileId} style={{ height: 'auto', maxHeight: '60vh', objectFit: 'contain' }} /></div>
          <button type="button" className="btn ghost" onClick={() => remove(viewing)}><Icon.trash />Apagar foto</button>
        </Sheet>
      )}
    </section>
  );
}
