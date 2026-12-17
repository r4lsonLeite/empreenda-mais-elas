import { ArrowRight, BookOpenCheck, CalendarClock, GraduationCap, Package, ShoppingBag, Store, TrendingUp, Users } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { Barra, BarrasHorizontais, Cabecalho, Cartao, Carregando, ErroCarga, Indicador, Selo } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { formatarData, formatarHorario, formatarMoeda, ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

const DIMENSOES = { digital: 'Tecnologia', gestao: 'Gestão', financas: 'Finanças', marketing: 'Divulgação', formalizacao: 'Formalização' }

function PainelEmpreendedora({ usuario }) {
  const { dados: m, carregando, erro, recarregar } = useDados('/metricas/minhas')
  if (carregando) return <Carregando />
  if (erro) return <ErroCarga erro={erro} tentar={recarregar} />
  const etapas = [
    { feito: m.perfil_completo, rotulo: 'Perfil completo', link: '/app/perfil' },
    { feito: Boolean(m.diagnostico), rotulo: 'Diagnóstico respondido', link: '/app/diagnostico' },
    { feito: Boolean(m.trilha), rotulo: 'Trilha gerada', link: '/app/trilha' },
    { feito: m.mentorias_realizadas > 0, rotulo: 'Primeira mentoria', link: '/app/mentorias' },
    { feito: m.produtos_ativos > 0, rotulo: 'Loja publicada', link: '/app/loja' },
  ]
  return (
    <>
      <Cabecalho titulo={`Olá, ${usuario.nome.split(' ')[0]}!`} subtitulo="Acompanhe o desenvolvimento e os próximos passos do seu negócio." />

      <Cartao className="mb-6 flex flex-col gap-4 bg-tinta !text-creme sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-creme/70">Seu próximo passo</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-white">{m.proximo_passo.rotulo}</p>
        </div>
        <Link to={m.proximo_passo.link} className="inline-flex items-center gap-2 self-start rounded-lg bg-terracota px-5 py-3 font-semibold text-white hover:bg-terracota-escuro sm:self-auto">
          Continuar <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </Cartao>

      <ol className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-5" aria-label="Sua jornada">
        {etapas.map((e, i) => (
          <li key={e.rotulo}>
            <Link to={e.link} className={`flex h-full items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${e.feito ? 'border-salvia/30 bg-salvia-claro text-salvia-escuro' : 'border-areia bg-white text-tinta-suave hover:border-tinta-fraca'}`}>
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${e.feito ? 'bg-salvia text-white' : 'bg-creme-escuro'}`}>{e.feito ? '✓' : i + 1}</span>
              <span className="font-medium">{e.rotulo}</span>
            </Link>
          </li>
        ))}
      </ol>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Indicador rotulo="Nível atual" icone={TrendingUp} valor={m.diagnostico ? ROTULOS.nivel[m.diagnostico.nivel] : '—'} detalhe={m.diagnostico ? `Pontuação ${m.diagnostico.score}/100` : 'Faça o diagnóstico'} />
        <Indicador rotulo="Trilha" icone={GraduationCap} valor={m.trilha ? `${m.trilha.percentual}%` : '—'} detalhe={m.trilha ? `${m.trilha.concluidos} de ${m.trilha.total} conteúdos · ${m.trilha.tipo}` : 'Ainda não gerada'} />
        <Indicador rotulo="Mentorias" icone={CalendarClock} valor={m.mentorias_realizadas} detalhe={m.proxima_mentoria ? `Próxima: ${formatarHorario(m.proxima_mentoria.inicio, m.proxima_mentoria.fim)}` : 'Nenhuma agendada'} />
        <Indicador rotulo="Vendas" icone={Store} valor={formatarMoeda(m.vendas_total)} detalhe={`${m.vendas_pedidos} pedidos · ${m.produtos_ativos} anúncios ativos`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Cartao>
          <h2 className="text-lg font-bold">Seu diagnóstico por área</h2>
          {m.diagnostico ? (
            <div className="mt-4">
              <BarrasHorizontais dados={Object.entries(m.diagnostico.dimensoes).map(([k, v]) => ({ rotulo: DIMENSOES[k], valor: v }))} formatar={(v) => `${v}%`} maximo={100} />
              {m.evolucao_score.length > 1 && (
                <p className="mt-4 text-sm text-tinta-suave">
                  Evolução: {m.evolucao_score.map((e) => e.score).join(' → ')} pontos ({m.evolucao_score.length} diagnósticos)
                </p>
              )}
            </div>
          ) : <p className="mt-3 text-tinta-suave">Responda ao diagnóstico para ver seus pontos fortes e onde focar.</p>}
        </Cartao>
        <Cartao>
          <h2 className="text-lg font-bold">Progresso da trilha</h2>
          {m.trilha ? (
            <>
              <div className="mt-4 flex items-baseline justify-between"><span className="text-sm text-tinta-suave">Trilha {m.trilha.tipo}</span><span className="font-bold">{m.trilha.percentual}%</span></div>
              <Barra valor={m.trilha.percentual} rotulo="Progresso da trilha" className="mt-2" />
              <p className="mt-3 text-sm text-tinta-suave">{m.conteudos_concluidos} conteúdos concluídos no total. {m.trilha.status === 'concluida' && <Selo tom="sucesso">Concluída</Selo>}</p>
              <Link to="/app/trilha" className="mt-4 inline-flex items-center gap-1 font-semibold text-terracota hover:underline">Abrir trilha <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </>
          ) : <p className="mt-3 text-tinta-suave">Depois do diagnóstico, gere sua trilha personalizada.</p>}
        </Cartao>
      </div>
    </>
  )
}

function PainelCliente({ usuario }) {
  const { dados: pedidos } = useDados('/marketplace/pedidos', [])
  return (
    <>
      <Cabecalho titulo={`Olá, ${usuario.nome.split(' ')[0]}!`} subtitulo="Obrigada por apoiar negócios de mulheres da região." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/marketplace" className="cartao flex items-center gap-4 p-6 hover:border-terracota"><ShoppingBag className="h-8 w-8 text-terracota" aria-hidden /><div><p className="text-lg font-bold">Explorar o marketplace</p><p className="text-sm text-tinta-suave">Doces, artesanato, beleza e serviços.</p></div></Link>
        <Link to="/app/pedidos" className="cartao flex items-center gap-4 p-6 hover:border-terracota"><Package className="h-8 w-8 text-salvia" aria-hidden /><div><p className="text-lg font-bold">Meus pedidos</p><p className="text-sm text-tinta-suave">{pedidos.length} pedidos realizados</p></div></Link>
      </div>
    </>
  )
}

function PainelMentora({ usuario }) {
  const { dados: sessoes, carregando } = useDados('/mentorias', [])
  const proximas = sessoes.filter((s) => ['agendada', 'em_andamento'].includes(s.status)).reverse()
  return (
    <>
      <Cabecalho titulo={`Olá, ${usuario.nome.split(' ')[0]}!`} subtitulo="Obrigada por compartilhar sua experiência com outras mulheres." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Indicador rotulo="Próximas sessões" valor={proximas.length} icone={CalendarClock} />
        <Indicador rotulo="Sessões realizadas" valor={sessoes.filter((s) => s.status === 'concluida').length} icone={BookOpenCheck} />
        <Indicador rotulo="Empreendedoras atendidas" valor={new Set(sessoes.map((s) => s.empreendedora.id)).size} icone={Users} />
      </div>
      <Cartao className="mt-6">
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Próximas sessões</h2><Link to="/app/sessoes" className="text-sm font-semibold text-terracota hover:underline">Ver todas</Link></div>
        {carregando ? <Carregando /> : proximas.length ? (
          <ul className="mt-3 divide-y divide-areia/70">
            {proximas.slice(0, 5).map((s) => <li key={s.id} className="py-3"><p className="font-semibold">{s.tema}</p><p className="text-sm text-tinta-suave">{s.empreendedora.nome} · {formatarHorario(s.inicio, s.fim)}</p></li>)}
          </ul>
        ) : <p className="mt-3 text-tinta-suave">Nenhuma sessão agendada. <Link to="/app/agenda" className="font-semibold text-terracota hover:underline">Abra horários na sua agenda.</Link></p>}
      </Cartao>
      <p className="mt-4 text-xs text-tinta-fraca">Membro desde {formatarData(usuario.data_cadastro)}.</p>
    </>
  )
}

export default function Painel() {
  const { usuario } = useAuth()
  if (usuario.tipo === 'admin') return <Navigate to="/admin" replace />
  if (usuario.tipo === 'mentora') return <PainelMentora usuario={usuario} />
  if (usuario.tipo === 'cliente') return <PainelCliente usuario={usuario} />
  return <PainelEmpreendedora usuario={usuario} />
}
