import { useEffect, useState } from 'react';
import { useStore } from './store.jsx';
import { Fab, Flower, Nav } from './components/ui.jsx';
import Login, { NovaSenha } from './screens/Login.jsx';
import Equipe from './screens/Equipe.jsx';
import Inicio from './screens/Inicio.jsx';
import Objetivos from './screens/Objetivos.jsx';
import Plano from './screens/Plano.jsx';
import Perfil from './screens/Perfil.jsx';
import Saude from './screens/Saude.jsx';
import Exames from './screens/Exames.jsx';
import Tratamento from './screens/Tratamento.jsx';
import Agenda from './screens/Agenda.jsx';
import Light from './screens/Light.jsx';
import Hidratacao from './screens/Hidratacao.jsx';
import Exercicios from './screens/Exercicios.jsx';
import Sono from './screens/Sono.jsx';
import Dispositivos from './screens/Dispositivos.jsx';
import Video from './screens/Video.jsx';
import Comunidade from './screens/Comunidade.jsx';
import Score from './screens/Score.jsx';
import Privacidade from './screens/Privacidade.jsx';
import Termos from './screens/Termos.jsx';
import Pacientes from './screens/Pacientes.jsx';
import Paciente from './screens/Paciente.jsx';
import ProAgenda from './screens/ProAgenda.jsx';

const ROUTES = {
  '/': [Inicio, 'Início'],
  '/objetivos': [Objetivos, 'Objetivos'],
  '/plano': [Plano, 'Planos ativos'],
  '/perfil': [Perfil, 'Perfil'],
  '/saude': [Saude, 'Saúde'],
  '/exames': [Exames, 'Exames'],
  '/sono': [Sono, 'Sono e sinais'],
  '/tratamento': [Tratamento, 'Medicações'],
  '/agenda': [Agenda, 'Agenda'],
  '/light': [Light, 'Light'],
  '/hidratacao': [Hidratacao, 'Hidratação'],
  '/exercicios': [Exercicios, 'Exercícios'],
  '/dispositivos': [Dispositivos, 'Anel e relógio'],
  '/video': [Video, 'Vídeo da semana'],
  '/comunidade': [Comunidade, 'Comunidade'],
  '/score': [Score, 'Health Score'],
  '/privacidade': [Privacidade, 'Privacidade'],
  '/equipe': [Equipe, 'Minha equipe'],
  '/termos': [Termos, 'Termos e Privacidade'],
};
/* Acesso do profissional de saúde: carteira de pacientes */
const PRO_ROUTES = {
  '/': [Pacientes, 'Pacientes'],
  '/paciente': [Paciente, 'Paciente'],
  '/agenda': [ProAgenda, 'Agenda'],
  '/perfil': [Perfil, 'Perfil'],
  '/privacidade': [Privacidade, 'Privacidade'],
  '/termos': [Termos, 'Termos e Privacidade'],
};
const NO_CHROME = ['/light', '/termos'];

const pathOf = (hash) => (hash.replace(/^#/, '') || '/').split('?')[0];

export default function App() {
  const { user, toast, ready, recovery } = useStore();
  const [hash, setHash] = useState(location.hash);
  const path = pathOf(hash);

  useEffect(() => {
    const on = () => setHash(location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const pro = user?.role === 'profissional';
  const routes = pro ? PRO_ROUTES : ROUTES;
  const route = routes[path] || routes['/'];
  const [Screen, title] = route;

  useEffect(() => {
    document.title = user ? `${title} · Realure` : 'Realure';
    // cada tela começa do topo
    document.querySelector('.scroll')?.scrollTo(0, 0);
  }, [hash, user, title]);

  if (!ready && !user) {
    return (
      <div className="app" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-busy="true">
        <Flower size={56} stroke={0.9} />
        <span className="sr-only">Carregando</span>
      </div>
    );
  }

  return (
    <div className="app">
      {recovery ? <NovaSenha /> : user ? (
        <>
          <Screen key={hash} />
          {!NO_CHROME.includes(path) && <>{!pro && <Fab />}<Nav pro={pro} path={routes[path] ? path : '/'} /></>}
        </>
      ) : path === '/termos' ? <Termos /> : <Login />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
