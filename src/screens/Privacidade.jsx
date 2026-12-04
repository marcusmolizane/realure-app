import { useEffect, useState } from 'react';
import { useStore, CONSENT_VERSION } from '../store.jsx';
import { Icon, Switch, TopBack } from '../components/ui.jsx';
import { readAccessLog } from '../carteira.js';
import { deleteFile } from '../files.js';

const CONSENT_LABEL = { termos: 'Termos de Uso e Política de Privacidade', dados_saude: 'Tratamento e compartilhamento dos dados de saúde com a equipe' };
const fmt = (iso) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/* Central de privacidade: direitos do titular (LGPD, art. 18) */
export default function Privacidade() {
  const { user, data, updateUser, deleteAccount, showToast } = useStore();
  const [confirm, setConfirm] = useState('');
  const isPro = user.role === 'profissional';
  const consents = user.consents || [];
  const share = [...consents].reverse().find((c) => c.type === 'dados_saude');
  const [access, setAccess] = useState(() => (isPro || user.cloud ? [] : readAccessLog(user.email).slice().reverse()));
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (isPro || !user.cloud) return;
    import('../cloud.js').then(({ myAccessLog }) => myAccessLog()).then((rows) => setAccess(rows.map((r) => ({
      at: r.at, who: r.who, council: r.council || '', what: r.action === 'VIEW' ? 'Visualizou seus dados de saúde' : `Alterou: ${r.table_name}`,
    })))).catch(() => {});
  }, []); // eslint-disable-line

  const setShare = (v) => {
    updateUser((u) => ({ ...u, consents: [...(u.consents || []), { type: 'dados_saude', version: CONSENT_VERSION, granted: v, at: new Date().toISOString() }] }));
    showToast(v ? 'Compartilhamento autorizado.' : 'Compartilhamento revogado. Sua equipe deixa de ver seus dados.');
  };

  const exportData = () => {
    const { hash, salt, photo, ...account } = user; // eslint-disable-line no-unused-vars
    const payload = { exportadoEm: new Date().toISOString(), conta: account, dados: data, acessos: access };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = `realure-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast('Arquivo com seus dados baixado.');
  };

  const remove = async () => {
    setBusy(true);
    const files = [...(data.labs?.docs || []).map((d) => d.fileId), ...(data.bodyPhotos?.items || []).map((i) => i.fileId)];
    if (!user.cloud) await Promise.all(files.map((id) => deleteFile(id).catch(() => {})));
    const ok = await deleteAccount();
    if (ok && user.cloud) await Promise.all(files.map((id) => deleteFile(id).catch(() => {})));   // cópias locais
    setBusy(false);
  };

  return (
    <div className="screen">
      <TopBack eyebrow="LGPD" title="Privacidade" back="#/perfil" />
      <main className="scroll" style={{ paddingTop: 8 }}>
        <section className="card" style={{ background: 'var(--butter)', borderColor: 'var(--butter-bd)' }}>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>Seus dados de saúde são <strong>dados sensíveis</strong> pela LGPD. Eles são usados só para o seu acompanhamento, você decide quem vê e pode pedir cópia ou exclusão a qualquer momento.</p>
        </section>

        {!isPro && (
          <section aria-label="Compartilhamento" className="card">
            <div className="between" style={{ gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>Compartilhar com minha equipe</span>
                <span className="small muted">Médico, nutricionista, psicóloga e educador físico vinculados a você</span>
              </div>
              <Switch on={!!share?.granted} onChange={setShare} label="Compartilhar dados com minha equipe" />
            </div>
          </section>
        )}

        <section aria-label="Histórico de consentimentos" className="card list">
          <h2 className="h2s" style={{ margin: '4px 0' }}>Seus consentimentos</h2>
          {[...consents].reverse().map((c, i) => (
            <div key={i} className="kv">
              <span className="k" style={{ flex: 1 }}>{CONSENT_LABEL[c.type] || c.type}<br /><span className="small">versão {c.version}</span></span>
              <span className="v">{c.granted ? 'Autorizado' : 'Revogado'}<br /><span className="small muted">{fmt(c.at)}</span></span>
            </div>
          ))}
        </section>

        {!isPro && (
          <section aria-label="Quem acessou" className="card list">
            <h2 className="h2s" style={{ margin: '4px 0' }}>Quem acessou seus dados</h2>
            {!access.length && <p className="note" style={{ paddingBottom: 8 }}>Nenhum acesso registrado ainda.</p>}
            {access.slice(0, 20).map((a, i) => (
              <div key={i} className="kv"><span className="k" style={{ flex: 1 }}>{a.who}{a.council ? ` · ${a.council}` : ''}<br /><span className="small">{a.what}</span></span><span className="v small muted">{fmt(a.at)}</span></div>
            ))}
          </section>
        )}

        <section aria-label="Seus direitos" className="card" style={{ gap: 10 }}>
          <h2 className="h2s">Seus direitos</h2>
          <button type="button" className="btn ghost" onClick={exportData}><Icon.doc />Baixar cópia dos meus dados</button>
          <a href="#/perfil" className="btn ghost">Corrigir meus dados</a>
          {!isPro && <a href="#/equipe" className="btn ghost">Escolher quem me acompanha</a>}
          <a href="#/termos" className="btn ghost">Ler Termos e Política de Privacidade</a>
        </section>

        <section aria-label="Excluir conta" className="card" style={{ gap: 10 }}>
          <h2 className="h2s">Excluir minha conta</h2>
          <p className="note">{user.cloud ? 'Apaga a conta, os registros, os laudos e as fotos, no servidor e neste aparelho. Quando a clínica passar a guardar prontuário no app, os documentos que a lei obriga a manter (20 anos para prontuário) ficarão bloqueados, sem uso, até o fim do prazo.' : 'Apaga a conta, os registros, os laudos e as fotos deste aparelho.'}</p>
          <label htmlFor="del" className="small">Para confirmar, digite <strong>EXCLUIR</strong></label>
          <input id="del" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
          <button type="button" className="btn" style={{ background: '#A12D2D' }} disabled={busy || confirm.trim().toUpperCase() !== 'EXCLUIR'} onClick={remove}>{busy ? 'Excluindo…' : 'Excluir conta e dados'}</button>
        </section>
        <p className="note" style={{ textAlign: 'center' }}>Encarregado de dados (DPO): a definir pela clínica.</p>
      </main>
    </div>
  );
}
