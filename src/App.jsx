import { useEffect, useState } from 'react';
import { useStore } from './store.jsx';
import { Fab, Nav } from './components/ui.jsx';
import Login from './screens/Login.jsx';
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
};
const NO_CHROME = ['/light'];

const getPath = () => (location.hash.replace(/^#/, '') || '/').split('?')[0];

export default function App() {
  const { user, toast } = useStore();
  const [path, setPath] = useState(getPath);

  useEffect(() => {
    const on = () => setPath(getPath());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const route = ROUTES[path] || ROUTES['/'];
  const [Screen, title] = route;

  useEffect(() => {
    document.title = user ? `${title} · Realure` : 'Realure';
    // cada tela começa do topo
    document.querySelector('.scroll')?.scrollTo(0, 0);
  }, [path, user, title]);

  return (
    <div className="app">
      {user ? (
        <>
          <Screen key={path} />
          {!NO_CHROME.includes(path) && <><Fab /><Nav path={ROUTES[path] ? path : '/'} /></>}
        </>
      ) : <Login />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
