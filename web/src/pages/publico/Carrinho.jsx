import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Botao, Cabecalho, Cartao, Entrada, Vazio } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useAviso } from '../../context/AvisoContext'
import { useCarrinho } from '../../context/CarrinhoContext'
import { api } from '../../lib/api'
import { formatarMoeda } from '../../lib/formato'

const FRETE = 10

export default function Carrinho() {
  const { usuario } = useAuth()
  const carrinho = useCarrinho()
  const aviso = useAviso()
  const navegar = useNavigate()
  const endPadrao = usuario?.endereco || {}
  const [modalidade, setModalidade] = useState('retirada')
  const [endereco, setEndereco] = useState({ logradouro: endPadrao.logradouro || '', cidade: endPadrao.cidade || '', estado: endPadrao.estado || 'CE', cep: endPadrao.cep || '' })
  const [salvar, setSalvar] = useState(!usuario?.endereco)
  const [enviando, setEnviando] = useState(false)

  const total = carrinho.subtotal + (modalidade === 'entrega' ? FRETE : 0)
  const envolve = usuario ? '' : 'mx-auto max-w-5xl px-4 py-10 sm:px-8'

  async function finalizar() {
    setEnviando(true)
    try {
      const pedido = await api.post('/marketplace/pedidos', {
        itens: carrinho.itens.map((i) => ({ id_anuncio: i.id, quantidade: i.quantidade })),
        modalidade_entrega: modalidade,
        ...(modalidade === 'entrega' && { endereco, salvar_endereco: salvar }),
      })
      carrinho.limpar()
      aviso.sucesso(`Pedido #${pedido.id} criado! Agora é só pagar.`)
      navegar(`/app/pedidos/${pedido.id}`)
    } catch (erro) {
      aviso.erro(erro)
    } finally {
      setEnviando(false)
    }
  }

  if (!carrinho.itens.length) {
    return (
      <div className={envolve}>
        <Cabecalho titulo="Carrinho" />
        <Vazio icone={ShoppingCart} titulo="Seu carrinho está vazio" texto="Que tal conhecer os produtos das empreendedoras?" acao={<Link to="/marketplace" className="font-semibold text-terracota hover:underline">Ir ao marketplace</Link>} />
      </div>
    )
  }

  return (
    <div className={envolve}>
      <Cabecalho titulo="Carrinho" subtitulo="Revise os itens. Preço e estoque são confirmados no momento do pedido." />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Cartao className="!p-0">
          <ul className="divide-y divide-areia/70">
            {carrinho.itens.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{item.titulo}</p>
                  <p className="text-sm text-tinta-suave">{item.vendedora} · {formatarMoeda(item.preco)} cada</p>
                </div>
                <div className="flex items-center gap-1 rounded-lg border border-areia">
                  <button type="button" className="p-2 hover:bg-creme-escuro" onClick={() => carrinho.alterar(item.id, item.quantidade - 1)} aria-label="Diminuir quantidade"><Minus className="h-4 w-4" /></button>
                  <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">{item.quantidade}</span>
                  <button type="button" className="p-2 hover:bg-creme-escuro" onClick={() => carrinho.alterar(item.id, item.quantidade + 1)} aria-label="Aumentar quantidade"><Plus className="h-4 w-4" /></button>
                </div>
                <p className="w-24 text-right font-semibold tabular-nums">{formatarMoeda(item.preco * item.quantidade)}</p>
                <button type="button" onClick={() => carrinho.remover(item.id)} className="rounded-lg p-2 text-tinta-fraca hover:bg-red-50 hover:text-red-700" aria-label={`Remover ${item.titulo}`}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        </Cartao>

        <Cartao className="h-fit space-y-5">
          <fieldset>
            <legend className="rotulo">Como você quer receber?</legend>
            <div className="space-y-2">
              {[['retirada', 'Retirar com a vendedora', 'Grátis'], ['entrega', 'Entrega no endereço', formatarMoeda(FRETE)]].map(([v, r, p]) => (
                <label key={v} className={`flex cursor-pointer items-center justify-between rounded-lg border-2 px-3 py-2.5 ${modalidade === v ? 'border-terracota' : 'border-areia'}`}>
                  <span className="flex items-center gap-2"><input type="radio" name="modalidade" value={v} checked={modalidade === v} onChange={() => setModalidade(v)} className="accent-terracota" /> {r}</span>
                  <span className="text-sm font-semibold">{p}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {modalidade === 'entrega' && (
            <div className="grid grid-cols-2 gap-3">
              <Entrada className="col-span-2" rotulo="Rua e número" value={endereco.logradouro} onChange={(e) => setEndereco({ ...endereco, logradouro: e.target.value })} />
              <Entrada rotulo="Cidade" value={endereco.cidade} onChange={(e) => setEndereco({ ...endereco, cidade: e.target.value })} />
              <Entrada rotulo="UF" maxLength={2} value={endereco.estado} onChange={(e) => setEndereco({ ...endereco, estado: e.target.value.toUpperCase() })} />
              <Entrada className="col-span-2" rotulo="CEP" inputMode="numeric" placeholder="00000-000" value={endereco.cep} onChange={(e) => setEndereco({ ...endereco, cep: e.target.value })} />
              {usuario && <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={salvar} onChange={(e) => setSalvar(e.target.checked)} className="accent-terracota" /> Salvar como meu endereço principal</label>}
            </div>
          )}
          <dl className="space-y-1 border-t border-areia/70 pt-4 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatarMoeda(carrinho.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Frete</dt><dd className="tabular-nums">{formatarMoeda(modalidade === 'entrega' ? FRETE : 0)}</dd></div>
            <div className="flex justify-between pt-2 text-lg font-bold"><dt>Total</dt><dd className="tabular-nums">{formatarMoeda(total)}</dd></div>
          </dl>
          {usuario ? (
            usuario.tipo === 'admin'
              ? <p className="text-sm text-tinta-suave">Contas administrativas não fazem compras.</p>
              : <Botao className="w-full" tamanho="lg" onClick={finalizar} carregando={enviando}>Fazer pedido</Botao>
          ) : (
            <div className="space-y-2">
              <Link to="/entrar" state={{ de: '/carrinho' }} className="block rounded-lg bg-terracota px-4 py-3 text-center font-semibold text-white hover:bg-terracota-escuro">Entrar para finalizar</Link>
              <Link to="/cadastro" className="block text-center text-sm font-semibold text-terracota hover:underline">Ainda não tenho conta</Link>
            </div>
          )}
        </Cartao>
      </div>
    </div>
  )
}
