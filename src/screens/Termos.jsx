import { useStore, CONSENT_VERSION } from '../store.jsx';
import { TopBack } from '../components/ui.jsx';

const SECTIONS = [
  ['Quem somos', 'A Realure é o aplicativo de acompanhamento dos pacientes da clínica. A clínica é a controladora dos dados; os profissionais da sua equipe tratam os dados em nome dela.'],
  ['Quais dados tratamos', 'Cadastro (nome, e-mail, CPF, data de nascimento, celular, cidade), dados de saúde (medições, bioimpedância, exames e laudos, fotos do corpo, medicações, sono, hidratação, atividade física, humor), agenda e conversas com o Light.'],
  ['Para quê', 'Para o seu acompanhamento de saúde e bem-estar: mostrar sua evolução, calcular o Health Score, lembrar doses e consultas e permitir que sua equipe acompanhe você. Não vendemos dados nem usamos para publicidade.'],
  ['Base legal', 'Dados de saúde são tratados com o seu consentimento específico (LGPD, art. 11, I) e para tutela da saúde por profissionais de saúde (art. 11, II, f). Dados de cadastro, para executar o serviço contratado (art. 7º, V) e cumprir obrigações legais (art. 7º, II).'],
  ['Inteligência artificial', 'O Light usa um modelo de IA para conversar e ler laudos. Enviamos só o necessário para cada pedido, sem CPF ou contato. O provedor não usa seus dados para treinar modelos. O Light não faz diagnóstico: decisões clínicas são sempre da sua equipe.'],
  ['Com quem compartilhamos', 'Somente com a equipe vinculada a você, se você autorizar, e com fornecedores que operam o serviço (hospedagem no Brasil e o provedor de IA), sob contrato e sigilo.'],
  ['Segurança', 'Dados criptografados em trânsito e armazenados; CPF criptografado no banco; cada profissional vê apenas seus pacientes; todo acesso fica registrado e você pode consultar quem viu seus dados.'],
  ['Por quanto tempo', 'Enquanto você usar o serviço. Ao excluir a conta, apagamos o que a lei permite; o prontuário é guardado por 20 anos (Lei 13.787/2018) apenas para cumprimento legal.'],
  ['Seus direitos', 'Confirmar e acessar seus dados, corrigir, pedir cópia (portabilidade), revogar o consentimento, pedir exclusão e saber com quem compartilhamos. Tudo pela tela Privacidade ou pelo encarregado de dados da clínica.'],
];

export default function Termos() {
  const { user } = useStore();
  return (
    <div className="screen">
      <TopBack eyebrow={`Versão ${CONSENT_VERSION}`} title="Termos e Privacidade" back={user ? '#/privacidade' : '#/'} />
      <main className="scroll no-nav" style={{ paddingTop: 8 }}>
        <p className="note" style={{ background: 'var(--peach)', color: 'var(--peach-ink)', padding: 12, borderRadius: 12 }}>Minuta para a versão de teste. Antes de usar com pacientes reais, este texto precisa ser revisado pelo jurídico e pelo encarregado de dados da clínica.</p>
        {SECTIONS.map(([t, body]) => (
          <section key={t} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <h2 className="h2s">{t}</h2>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55 }}>{body}</p>
          </section>
        ))}
      </main>
    </div>
  );
}
