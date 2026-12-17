import {
  BarChart3, Bell, BookOpen, CalendarClock, ClipboardCheck, GraduationCap, Handshake, LayoutDashboard, LifeBuoy, LogOut,
  Megaphone, Menu, Package, ShoppingBag, ShoppingCart, Star, Store, User, Users, X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCarrinho } from '../context/CarrinhoContext'
import { api } from '../lib/api'
import { iniciais, ROTULOS } from '../lib/formato'
import AssistenteSuporte from './AssistenteSuporte'
import Logo from './Logo'

const MENUS = {
  empreendedora: [
    { para: '/app', rotulo: 'Meu painel', icone: LayoutDashboard, fim: true },
    { para: '/app/perfil', rotulo: 'Meu perfil', icone: User },
    { para: '/app/diagnostico', rotulo: 'Diagnóstico', icone: ClipboardCheck },
    { para: '/app/trilha', rotulo: 'Minha trilha', icone: GraduationCap },
    { para: '/app/mentorias', rotulo: 'Mentorias', icone: CalendarClock },
    { para: '/app/loja', rotulo: 'Minha loja', icone: Store },
    { para: '/marketplace', rotulo: 'Marketplace', icone: ShoppingBag },
    { para: '/app/pedidos', rotulo: 'Minhas compras', icone: Package },
    { para: '/app/parceiros', rotulo: 'Parceiros e crédito', icone: Handshake },
    { para: '/app/suporte', rotulo: 'Ajuda', icone: LifeBuoy },
  ],
  cliente: [
    { para: '/app', rotulo: 'Início', icone: LayoutDashboard, fim: true },
    { para: '/marketplace', rotulo: 'Marketplace', icone: ShoppingBag },
    { para: '/app/pedidos', rotulo: 'Meus pedidos', icone: Package },
    { para: '/app/perfil', rotulo: 'Meu perfil', icone: User },
    { para: '/app/suporte', rotulo: 'Ajuda', icone: LifeBuoy },
  ],
  mentora: [
    { para: '/app', rotulo: 'Início', icone: LayoutDashboard, fim: true },
    { para: '/app/agenda', rotulo: 'Minha agenda', icone: CalendarClock },
    { para: '/app/sessoes', rotulo: 'Sessões', icone: BookOpen },
    { para: '/app/perfil', rotulo: 'Meu perfil', icone: User },
    { para: '/app/suporte', rotulo: 'Ajuda', icone: LifeBuoy },
  ],
  admin: [
    { para: '/admin', rotulo: 'Visão geral', icone: BarChart3, fim: true },
    { para: '/admin/usuarias', rotulo: 'Usuárias', icone: Users },
    { para: '/admin/conteudos', rotulo: 'Conteúdos', icone: BookOpen },
    { para: '/admin/mentorias', rotulo: 'Mentorias e avaliações', icone: Star },
    { para: '/admin/parceiros', rotulo: 'Parceiros', icone: Handshake },
    { para: '/admin/comunicados', rotulo: 'Comunicados', icone: Megaphone },
    { para: '/app/perfil', rotulo: 'Meu perfil', icone: User },
  ],
}

function BotaoCarrinho({ claro = false }) {
  const { quantidadeTotal } = useCarrinho()
  return (
    <Link to="/carrinho" className={`relative rounded-lg p-2 ${claro ? 'hover:bg-white/70' : 'hover:bg-creme-escuro'}`} aria-label={`Carrinho com ${quantidadeTotal} itens`}>
      <ShoppingCart className="h-5 w-5" />
      {quantidadeTotal > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-terracota px-1 text-[11px] font-bold text-white">{quantidadeTotal}</span>
      )}
    </Link>
  )
}

function Sino() {
  const [naoLidas, setNaoLidas] = useState(0)
  const local = useLocation()
  useEffect(() => {
    let ativo = true
    api.get('/notificacoes').then((d) => ativo && setNaoLidas(d.nao_lidas)).catch(() => {})
    return () => { ativo = false }
  }, [local.pathname])
  return (
    <Link to="/app/notificacoes" className="relative rounded-lg p-2 hover:bg-creme-escuro" aria-label={`Notificações: ${naoLidas} não lidas`}>
      <Bell className="h-5 w-5" />
      {naoLidas > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-terracota ring-2 ring-white" />}
    </Link>
  )
}

export function LayoutApp() {
  const { usuario, sair } = useAuth()
  const navegar = useNavigate()
  const local = useLocation()
  const [menuAberto, setMenuAberto] = useState(false)
  const itens = MENUS[usuario.tipo] || MENUS.cliente

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMenuAberto(false), [local.pathname])

  const lateral = (
    <nav className="flex h-full flex-col" aria-label="Menu principal">
      <div className="px-5 pb-6 pt-5"><Logo para={usuario.tipo === 'admin' ? '/admin' : '/app'} compacto /></div>
      <ul className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {itens.map(({ para, rotulo, icone: Icone, fim }) => (
          <li key={para}>
            <NavLink
              to={para}
              end={fim}
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium transition ${isActive ? 'bg-terracota-claro font-semibold text-terracota-escuro' : 'text-tinta-suave hover:bg-creme-escuro hover:text-tinta'}`}
            >
              <Icone className="h-[18px] w-[18px]" aria-hidden /> {rotulo}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="border-t border-areia/70 p-4">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-salvia-claro text-sm font-bold text-salvia-escuro">{iniciais(usuario.nome)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{usuario.nome}</p>
            <p className="text-xs text-tinta-fraca">{ROTULOS.tipo[usuario.tipo]}</p>
          </div>
          <button type="button" onClick={async () => { await sair(); navegar('/') }} className="rounded-lg p-2 text-tinta-fraca hover:bg-creme-escuro hover:text-terracota" aria-label="Sair" title="Sair">
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-areia/70 bg-white lg:block">{lateral}</aside>
      {menuAberto && (
        <div className="fixed inset-0 z-40 bg-tinta/40 lg:hidden" onClick={() => setMenuAberto(false)}>
          <aside className="h-full w-72 bg-white" onClick={(e) => e.stopPropagation()}>{lateral}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-areia/70 bg-creme/90 px-4 py-3 backdrop-blur sm:px-8">
          <div className="flex items-center gap-2">
            <button type="button" className="rounded-lg p-2 hover:bg-creme-escuro lg:hidden" onClick={() => setMenuAberto(true)} aria-label="Abrir menu">
              {menuAberto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <span className="lg:hidden"><Logo para="/app" compacto /></span>
          </div>
          <div className="flex items-center gap-1">
            {usuario.tipo !== 'admin' && usuario.tipo !== 'mentora' && <BotaoCarrinho />}
            <Sino />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <Outlet />
        </main>
      </div>
      <AssistenteSuporte />
    </div>
  )
}

export function LayoutPublico() {
  const { usuario } = useAuth()
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-areia/50 bg-creme/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-8">
          <Logo className="shrink-0" />
          <nav className="flex items-center gap-0.5 whitespace-nowrap text-[15px] font-medium sm:gap-2" aria-label="Navegação">
            <NavLink to="/marketplace" className="hidden rounded-lg px-3 py-2 hover:bg-creme-escuro sm:block">Marketplace</NavLink>
            <NavLink to="/parceiros" className="hidden rounded-lg px-3 py-2 hover:bg-creme-escuro sm:block">Parceiros</NavLink>
            <BotaoCarrinho claro />
            {usuario ? (
              <Link to={usuario.tipo === 'admin' ? '/admin' : '/app'} className="rounded-lg bg-terracota px-4 py-2 font-semibold text-white hover:bg-terracota-escuro">Meu painel</Link>
            ) : (
              <>
                <Link to="/entrar" className="rounded-lg px-2 py-2 hover:bg-creme-escuro sm:px-3">Entrar</Link>
                <Link to="/cadastro" className="rounded-lg bg-terracota px-3 py-2 font-semibold sm:px-4 text-white hover:bg-terracota-escuro">Cadastre-se</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <Rodape />
    </div>
  )
}

export function Rodape() {
  return (
    <footer className="border-t border-areia/70 bg-white">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm text-tinta-suave sm:grid-cols-3 sm:px-8">
        <div>
          <Logo compacto />
          <p className="mt-3">Plataforma de apoio a mulheres empreendedoras locais: capacitação, mentoria e vendas em um só lugar.</p>
        </div>
        <div>
          <p className="font-semibold text-tinta">Projeto Integrado I — UFCA</p>
          <p className="mt-2">Análise e Desenvolvimento de Sistemas · Equipe 03 · Polo Lavras da Mangabeira</p>
        </div>
        <div>
          <p className="font-semibold text-tinta">Aviso</p>
          <p className="mt-2">Projeto acadêmico. Pagamentos funcionam em modo de demonstração (sandbox) e não realizam cobranças reais.</p>
        </div>
      </div>
    </footer>
  )
}
