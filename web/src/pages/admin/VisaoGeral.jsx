import { Activity, CalendarCheck, GraduationCap, ShoppingBag, Star, Users } from 'lucide-react'
import { BarrasHorizontais, Cabecalho, Cartao, Carregando, ErroCarga, Indicador } from '../../components/ui'
import { formatarMoeda, ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

const ROTULO_TRILHA = { ativa: 'Ativa', concluida: 'Concluída', substituida: 'Substituída', inicial: 'Inicial', acelerada: 'Acelerada' }
const paraBarras = (obj, rotulos = {}) => Object.entries(obj || {}).map(([k, v]) => ({ rotulo: rotulos[k] || k, valor: v }))
const EVENTOS = {
  cadastro: 'Cadastros', login: 'Acessos', perfil_completo: 'Perfis completos', diagnostico_realizado: 'Diagnósticos', trilha_inicial_gerada: 'Trilhas iniciais geradas', trilha_acelerada_gerada: 'Trilhas aceleradas geradas',
  conteudo_iniciado: 'Aulas iniciadas', conteudo_concluido: 'Aulas concluídas', trilha_concluida: 'Trilhas concluídas', mentoria_agendada: 'Mentorias agendadas',
  mentoria_realizada: 'Mentorias realizadas', mentoria_avaliada: 'Mentorias avaliadas', produto_cadastrado: 'Produtos cadastrados', anuncio_publicado: 'Anúncios publicados',
  pedido_criado: 'Pedidos', pedido_pago: 'Pedidos pagos', venda_realizada: 'Vendas', interesse_capacitacao: 'Interesse em capacitação',
  interesse_microcredito: 'Interesse em microcrédito', interesse_rede: 'Interesse em redes',
}
const soma = (obj) => Object.values(obj || {}).reduce((a, b) => a + b, 0)

function Grafico({ titulo, largo, children }) {
  return <Cartao className={largo ? "lg:col-span-2" : ""}><h2 className="mb-4 text-base font-bold">{titulo}</h2>{children}</Cartao>
}

export default function VisaoGeral() {
  const { dados: m, carregando, erro, recarregar } = useDados('/admin/metricas')
  if (carregando) return <Carregando />
  if (erro) return <ErroCarga erro={erro} tentar={recarregar} />
  const atividade = m.atividade_14_dias || []
  const maxAtiv = Math.max(1, ...atividade.map((d) => d.eventos))
  return (
    <>
      <Cabecalho titulo="Painel de impacto" subtitulo="Indicadores consolidados da plataforma (passo 10 do fluxograma: monitoramento de métricas)." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Indicador rotulo="Usuárias" icone={Users} valor={soma(m.usuarias_por_tipo)} detalhe={`${m.usuarias_por_tipo?.empreendedora || 0} empreendedoras`} />
        <Indicador rotulo="Diagnósticos" icone={Activity} valor={soma(m.diagnosticos_por_nivel)} />
        <Indicador rotulo="Trilhas" icone={GraduationCap} valor={soma(m.trilhas_por_status)} detalhe={`${m.trilhas_por_status?.concluida || 0} concluídas`} />
        <Indicador rotulo="Mentorias" icone={CalendarCheck} valor={soma(m.mentorias_por_status)} detalhe={`${m.mentorias_por_status?.concluida || 0} realizadas`} />
        <Indicador rotulo="Nota média" icone={Star} valor={m.nota_media_mentorias ? `${m.nota_media_mentorias} / 5` : '—'} detalhe="avaliação das mentorias" />
        <Indicador rotulo="Volume de vendas" icone={ShoppingBag} valor={formatarMoeda(m.volume_vendas)} detalhe={`${m.anuncios_ativos} anúncios ativos`} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Grafico titulo="Usuárias por perfil"><BarrasHorizontais dados={paraBarras(m.usuarias_por_tipo, ROTULOS.tipo)} /></Grafico>
        <Grafico titulo="Diagnósticos por nível"><BarrasHorizontais dados={paraBarras(m.diagnosticos_por_nivel, ROTULOS.nivel)} /></Grafico>
        <Grafico titulo="Trilhas por tipo"><BarrasHorizontais dados={paraBarras(m.trilhas_por_tipo, ROTULO_TRILHA)} /></Grafico>
        <Grafico titulo="Mentorias por status"><BarrasHorizontais dados={paraBarras(m.mentorias_por_status, ROTULOS.mentoria)} /></Grafico>
        <Grafico titulo="Pedidos por status"><BarrasHorizontais dados={paraBarras(m.pedidos_por_status, ROTULOS.pedido)} /></Grafico>
        <Grafico titulo={`Engajamento nos últimos 30 dias (${soma(m.eventos_30_dias)} eventos)`}>
          <BarrasHorizontais dados={paraBarras(m.eventos_30_dias, EVENTOS).sort((a, b) => b.valor - a.valor)} />
        </Grafico>
        <Grafico titulo="Atividade diária (últimos 14 dias)" largo>
          <div className="flex h-40 items-end gap-1" role="img" aria-label="Eventos registrados por dia nos últimos 14 dias">
            {atividade.map((d) => (
              <div key={d.data} className="group relative flex h-full flex-1 flex-col justify-end" title={`${d.data}: ${d.eventos} eventos`}>
                <div className="rounded-t-[4px] bg-terracota" style={{ height: `${(d.eventos / maxAtiv) * 100}%`, minHeight: d.eventos ? 4 : 0 }} />
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-tinta-fraca"><span>{atividade[0]?.data?.slice(5)}</span><span>{atividade.at(-1)?.data?.slice(5)}</span></div>
        </Grafico>
      </div>
    </>
  )
}
