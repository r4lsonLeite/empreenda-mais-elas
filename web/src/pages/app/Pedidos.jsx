import { ChevronRight, Package } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cabecalho, Carregando, ErroCarga, Selo, tomStatus, Vazio } from '../../components/ui'
import { formatarData, formatarMoeda, ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

export default function Pedidos() {
  const { dados, carregando, erro, recarregar } = useDados('/marketplace/pedidos', [])
  return (
    <>
      <Cabecalho titulo="Meus pedidos" subtitulo="Compras feitas no marketplace." />
      {carregando ? <Carregando /> : erro ? <ErroCarga erro={erro} tentar={recarregar} /> : dados.length === 0 ? (
        <Vazio icone={Package} titulo="Nenhum pedido ainda" texto="Explore o marketplace e apoie negócios de mulheres da região." acao={<Link to="/marketplace" className="rounded-lg bg-terracota px-4 py-2.5 font-semibold text-white">Ir ao marketplace</Link>} />
      ) : (
        <ul className="space-y-3">
          {dados.map((p) => (
            <li key={p.id}>
              <Link to={`/app/pedidos/${p.id}`} className="cartao flex items-center gap-4 p-5 hover:border-terracota">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-bold">Pedido #{p.id}</span><Selo tom={tomStatus(p.status)}>{ROTULOS.pedido[p.status]}</Selo></div>
                  <p className="truncate text-sm text-tinta-suave">{p.itens.map((i) => `${i.quantidade}× ${i.titulo}`).join(', ')}</p>
                  <p className="text-xs text-tinta-fraca">{formatarData(p.data_criacao, true)}</p>
                </div>
                <span className="font-bold">{formatarMoeda(p.valor_total)}</span>
                <ChevronRight className="h-5 w-5 text-tinta-fraca" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
