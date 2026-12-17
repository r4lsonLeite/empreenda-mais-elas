import { ArrowLeft, Check, Copy, CreditCard, QrCode } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Botao, Cartao, Carregando, Entrada, ErroCarga, Selo, tomStatus } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { formatarData, formatarMoeda, ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

const ETAPAS = ['aguardando_pagamento', 'pago', 'enviado', 'entregue']

function Pagamento({ pedido, aoAtualizar }) {
  const aviso = useAviso()
  const [meio, setMeio] = useState('pix')
  const [cartao, setCartao] = useState({ numero: '', nome: '', validade: '', cvv: '' })
  const [enviando, setEnviando] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const pendente = pedido.fatura.pagamentos.find((p) => p.status === 'pendente' && p.meio === 'pix')

  async function pagar(e) {
    e?.preventDefault()
    setEnviando(true)
    try {
      const corpo = meio === 'pix' ? { meio } : { meio, cartao }
      const r = await api.post(`/marketplace/pedidos/${pedido.id}/pagamentos`, corpo)
      if (r.status === 'aprovado') aviso.sucesso('Pagamento aprovado!')
      else if (r.status === 'recusado') aviso.erro('Pagamento recusado pelo emissor. Tente outro cartão.')
      setCartao({ numero: '', nome: '', validade: '', cvv: '' })
      aoAtualizar()
    } catch (erro) {
      aviso.erro(erro)
    } finally {
      setEnviando(false)
    }
  }

  async function confirmarPix() {
    setEnviando(true)
    try {
      await api.post(`/marketplace/pagamentos/${pendente.id}/confirmar-pix`)
      aviso.sucesso('PIX confirmado! Pedido pago.')
      aoAtualizar()
    } catch (erro) {
      aviso.erro(erro)
    } finally {
      setEnviando(false)
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(pendente.pix_copia_e_cola)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      aviso.erro('Não foi possível copiar. Selecione o código manualmente.')
    }
  }

  return (
    <Cartao>
      <h2 className="text-lg font-bold">Pagamento</h2>
      <p className="text-sm text-tinta-suave">Fatura #{pedido.fatura.id} · vence em {formatarData(pedido.fatura.vencimento, true)}</p>
      <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-950">Ambiente de demonstração (sandbox): nenhum valor real é cobrado.</p>
      <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Forma de pagamento">
        {[['pix', 'PIX', QrCode], ['cartao', 'Cartão de crédito', CreditCard]].map(([v, r, Icone]) => (
          <button key={v} type="button" role="radio" aria-checked={meio === v} onClick={() => setMeio(v)} className={`flex items-center justify-center gap-2 rounded-lg border-2 px-3 py-3 font-semibold ${meio === v ? 'border-terracota bg-terracota-claro/40' : 'border-areia'}`}>
            <Icone className="h-5 w-5" aria-hidden /> {r}
          </button>
        ))}
      </div>
      {meio === 'pix' ? (
        pendente ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm font-semibold">PIX copia e cola</p>
            <textarea readOnly className="campo h-24 font-mono text-xs" value={pendente.pix_copia_e_cola} aria-label="Código PIX" />
            <div className="flex flex-wrap gap-2">
              <Botao variante="secundario" onClick={copiar}>{copiado ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copiado ? 'Copiado' : 'Copiar código'}</Botao>
              <Botao onClick={confirmarPix} carregando={enviando}>Simular confirmação do banco</Botao>
            </div>
          </div>
        ) : <Botao className="mt-4 w-full" onClick={pagar} carregando={enviando}>Gerar PIX de {formatarMoeda(pedido.fatura.valor)}</Botao>
      ) : (
        <form onSubmit={pagar} className="mt-4 grid gap-3 sm:grid-cols-2" autoComplete="off">
          <Entrada className="sm:col-span-2" rotulo="Número do cartão" inputMode="numeric" autoComplete="off" value={cartao.numero} onChange={(e) => setCartao({ ...cartao, numero: e.target.value })} required dica="Teste: 4242 4242 4242 4242 (aprova) · 4000 0000 0000 0002 (recusa)" />
          <Entrada className="sm:col-span-2" rotulo="Nome impresso" value={cartao.nome} onChange={(e) => setCartao({ ...cartao, nome: e.target.value })} required />
          <Entrada rotulo="Validade (MM/AA)" placeholder="12/30" value={cartao.validade} onChange={(e) => setCartao({ ...cartao, validade: e.target.value })} required />
          <Entrada rotulo="CVV" inputMode="numeric" maxLength={4} value={cartao.cvv} onChange={(e) => setCartao({ ...cartao, cvv: e.target.value })} required />
          <Botao type="submit" className="sm:col-span-2" carregando={enviando}>Pagar {formatarMoeda(pedido.fatura.valor)}</Botao>
        </form>
      )}
    </Cartao>
  )
}

export default function PedidoDetalhe() {
  const { id } = useParams()
  const { usuario } = useAuth()
  const aviso = useAviso()
  const { dados: p, carregando, erro, recarregar } = useDados(`/marketplace/pedidos/${id}`)

  async function cancelar() {
    if (!window.confirm('Cancelar este pedido? O estoque volta para a vendedora.')) return
    try {
      await api.post(`/marketplace/pedidos/${id}/cancelar`)
      aviso.sucesso('Pedido cancelado.')
      recarregar()
    } catch (e) {
      aviso.erro(e)
    }
  }

  if (carregando) return <Carregando />
  if (erro) return <ErroCarga erro={erro} tentar={recarregar} />
  const souCliente = p.cliente.id === usuario.id
  const indice = ETAPAS.indexOf(p.status)

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/app/pedidos" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-tinta-suave hover:text-terracota"><ArrowLeft className="h-4 w-4" aria-hidden /> Meus pedidos</Link>
      <div className="mb-6 flex flex-wrap items-center gap-3"><h1 className="text-3xl font-extrabold">Pedido #{p.id}</h1><Selo tom={tomStatus(p.status)}>{ROTULOS.pedido[p.status]}</Selo></div>

      {p.status !== 'cancelado' && (
        <ol className="mb-6 grid grid-cols-4 gap-2 text-center text-xs font-semibold" aria-label="Andamento do pedido">
          {ETAPAS.map((e, i) => (
            <li key={e} className={`rounded-lg px-2 py-2 ${i <= indice ? 'bg-salvia text-white' : 'bg-creme-escuro text-tinta-fraca'}`} aria-current={i === indice ? 'step' : undefined}>{ROTULOS.pedido[e]}</li>
          ))}
        </ol>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Cartao>
            <h2 className="text-lg font-bold">Itens</h2>
            <ul className="mt-3 divide-y divide-areia/70">
              {p.itens.map((i) => (
                <li key={i.id} className="flex justify-between gap-3 py-2.5 text-sm">
                  <span><span className="font-semibold">{i.quantidade}× {i.titulo}</span><br /><span className="text-tinta-fraca">por {i.vendedora} · {formatarMoeda(i.preco_unitario)} cada</span></span>
                  <span className="font-medium">{formatarMoeda(i.subtotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-areia pt-3 text-sm">
              <div className="flex justify-between"><dt>Frete</dt><dd>{formatarMoeda(p.valor_frete)}</dd></div>
              <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatarMoeda(p.valor_total)}</dd></div>
            </dl>
          </Cartao>
          <Cartao>
            <h2 className="text-lg font-bold">Entrega</h2>
            <p className="mt-1 text-sm text-tinta-suave">{p.modalidade_entrega === 'entrega' ? p.endereco_entrega : 'Retirada combinada diretamente com a vendedora.'}</p>
          </Cartao>
          {p.fatura?.pagamentos.length > 0 && (
            <Cartao>
              <h2 className="text-lg font-bold">Histórico de pagamentos</h2>
              <ul className="mt-2 space-y-2 text-sm">
                {p.fatura.pagamentos.map((pg) => (
                  <li key={pg.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span>{pg.detalhe}<br /><span className="font-mono text-xs text-tinta-fraca">{pg.transacao_gateway}</span></span>
                    <Selo tom={tomStatus(pg.status)}>{ROTULOS.pagamento[pg.status]}</Selo>
                  </li>
                ))}
              </ul>
            </Cartao>
          )}
        </div>
        <div className="space-y-4">
          {souCliente && p.status === 'aguardando_pagamento' && p.fatura && <Pagamento pedido={p} aoAtualizar={recarregar} />}
          {p.status === 'pago' && <Cartao className="bg-salvia-claro"><p className="font-semibold text-salvia-escuro">Pagamento confirmado! As vendedoras foram avisadas e vão preparar seu pedido.</p></Cartao>}
          {souCliente && p.status === 'aguardando_pagamento' && <Botao variante="fantasma" className="w-full" onClick={cancelar}>Cancelar pedido</Botao>}
        </div>
      </div>
    </div>
  )
}
