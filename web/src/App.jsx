import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Carregando } from './components/ui'
import { LayoutApp, LayoutPublico } from './components/Layouts'
import { useAuth } from './context/AuthContext'
import AdminComunicados from './pages/admin/Comunicados'
import AdminConteudos from './pages/admin/Conteudos'
import AdminMentorias from './pages/admin/Mentorias'
import AdminParceiros from './pages/admin/Parceiros'
import AdminUsuarias from './pages/admin/Usuarias'
import AdminVisaoGeral from './pages/admin/VisaoGeral'
import Agenda from './pages/app/Agenda'
import Conteudo from './pages/app/Conteudo'
import Diagnostico from './pages/app/Diagnostico'
import Loja from './pages/app/Loja'
import Mentorias from './pages/app/Mentorias'
import Notificacoes from './pages/app/Notificacoes'
import Painel from './pages/app/Painel'
import PedidoDetalhe from './pages/app/PedidoDetalhe'
import Pedidos from './pages/app/Pedidos'
import Perfil from './pages/app/Perfil'
import Sessoes from './pages/app/Sessoes'
import Suporte from './pages/app/Suporte'
import Trilha from './pages/app/Trilha'
import Cadastro from './pages/publico/Cadastro'
import Carrinho from './pages/publico/Carrinho'
import Entrar from './pages/publico/Entrar'
import Inicio from './pages/publico/Inicio'
import Marketplace from './pages/publico/Marketplace'
import Parceiros from './pages/publico/Parceiros'

function Protegida({ tipos, children }) {
  const { usuario, carregando } = useAuth()
  const local = useLocation()
  if (carregando) return <Carregando />
  if (!usuario) return <Navigate to="/entrar" replace state={{ de: local.pathname }} />
  if (tipos && !tipos.includes(usuario.tipo)) return <Navigate to={usuario.tipo === 'admin' ? '/admin' : '/app'} replace />
  return children
}

export default function App() {
  const { usuario } = useAuth()
  const logada = usuario && <LayoutApp />
  return (
    <Routes>
      <Route element={<LayoutPublico />}>
        <Route index element={<Inicio />} />
        <Route path="entrar" element={<Entrar />} />
        <Route path="cadastro" element={<Cadastro />} />
      </Route>

      {/* Marketplace, carrinho e parceiros são públicos, mas aparecem dentro do painel quando há sessão. */}
      <Route element={logada || <LayoutPublico />}>
        <Route path="marketplace" element={<Marketplace />} />
        <Route path="carrinho" element={<Carrinho />} />
        <Route path="parceiros" element={<Parceiros />} />
      </Route>

      <Route path="app" element={<Protegida><LayoutApp /></Protegida>}>
        <Route index element={<Painel />} />
        <Route path="perfil" element={<Perfil />} />
        <Route path="notificacoes" element={<Notificacoes />} />
        <Route path="suporte" element={<Suporte />} />
        <Route path="pedidos" element={<Pedidos />} />
        <Route path="pedidos/:id" element={<PedidoDetalhe />} />
        <Route path="parceiros" element={<Parceiros />} />
        <Route path="diagnostico" element={<Protegida tipos={['empreendedora']}><Diagnostico /></Protegida>} />
        <Route path="trilha" element={<Protegida tipos={['empreendedora']}><Trilha /></Protegida>} />
        <Route path="conteudos/:id" element={<Conteudo />} />
        <Route path="mentorias" element={<Protegida tipos={['empreendedora']}><Mentorias /></Protegida>} />
        <Route path="loja" element={<Protegida tipos={['empreendedora']}><Loja /></Protegida>} />
        <Route path="agenda" element={<Protegida tipos={['mentora']}><Agenda /></Protegida>} />
        <Route path="sessoes" element={<Protegida tipos={['mentora']}><Sessoes /></Protegida>} />
      </Route>

      <Route path="admin" element={<Protegida tipos={['admin']}><LayoutApp /></Protegida>}>
        <Route index element={<AdminVisaoGeral />} />
        <Route path="usuarias" element={<AdminUsuarias />} />
        <Route path="conteudos" element={<AdminConteudos />} />
        <Route path="mentorias" element={<AdminMentorias />} />
        <Route path="parceiros" element={<AdminParceiros />} />
        <Route path="comunicados" element={<AdminComunicados />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
