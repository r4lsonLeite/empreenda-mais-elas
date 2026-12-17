import { ImageOff, Search, ShoppingBag, ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { Botao, Cabecalho, Carregando, ErroCarga, Modal, Selo, Vazio } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useAviso } from '../../context/AvisoContext'
import { useCarrinho } from '../../context/CarrinhoContext'
import { formatarMoeda, ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

function Imagem({ anuncio, className }) {
  const [falhou, setFalhou] = useState(false)
  if (anuncio.imagem_url && !falhou) {
    return <img src={anuncio.imagem_url} alt={anuncio.titulo} className={`object-cover ${className}`} loading="lazy" referrerPolicy="no-referrer" onError={() => setFalhou(true)} />
  }
  return (
    <div className={`grid place-items-center bg-gradient-to-br from-areia to-salvia-claro ${className}`} aria-hidden>
      {anuncio.imagem_url ? <ImageOff className="h-8 w-8 text-tinta-fraca" /> : <span className="font-display text-4xl font-extrabold text-white/90">{anuncio.titulo.slice(0, 1)}</span>}
    </div>
  )
}

export default function Marketplace() {
  const { usuario } = useAuth()
  const carrinho = useCarrinho()
  const aviso = useAviso()
  const [busca, setBusca] = useState('')
  const [termo, setTermo] = useState('')
  const [categoria, setCategoria] = useState('')
  const [aberto, setAberto] = useState(null)
  const params = new URLSearchParams({ ...(termo && { q: termo }), ...(categoria && { categoria }) })
  const { dados: anuncios, carregando, erro, recarregar } = useDados(`/marketplace/anuncios?${params}`, [])

  function adicionar(anuncio) {
    if (usuario && anuncio.vendedora.id === usuario.id) return aviso.erro('Este produto é seu — ele aparece aqui como as clientes veem.')
    carrinho.adicionar(anuncio)
    aviso.sucesso(`“${anuncio.titulo}” foi para o carrinho.`)
    setAberto(null)
  }

  return (
    <div className={usuario ? '' : 'mx-auto max-w-6xl px-4 py-10 sm:px-8'}>
      <Cabecalho titulo="Marketplace" subtitulo="Produtos e serviços de mulheres empreendedoras da região. Cada compra fortalece um negócio local." />

      <form onSubmit={(e) => { e.preventDefault(); setTermo(busca.trim()) }} className="mb-4 flex gap-2">
        <label htmlFor="busca" className="sr-only">Buscar produtos</label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tinta-fraca" aria-hidden />
          <input id="busca" className="campo !pl-9" placeholder="Buscar bolo, crochê, maquiagem…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <Botao type="submit">Buscar</Botao>
      </form>
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoria">
        {[['', 'Todas'], ...Object.entries(ROTULOS.categoriaProduto)].map(([v, r]) => (
          <button key={v} type="button" onClick={() => setCategoria(v)} aria-pressed={categoria === v}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${categoria === v ? 'border-tinta bg-tinta text-white' : 'border-areia bg-white hover:border-tinta-fraca'}`}>{r}</button>
        ))}
      </div>

      {erro && <ErroCarga erro={erro} tentar={recarregar} />}
      {carregando ? <Carregando /> : anuncios.length === 0 ? (
        <Vazio icone={ShoppingBag} titulo="Nenhum produto encontrado" texto="Tente outra busca ou categoria." />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {anuncios.map((a) => (
            <li key={a.id} className="cartao flex flex-col overflow-hidden">
              <button type="button" onClick={() => setAberto(a)} className="text-left" aria-label={`Ver detalhes de ${a.titulo}`}>
                <Imagem anuncio={a} className="aspect-[4/3] w-full" />
              </button>
              <div className="flex flex-1 flex-col p-5">
                <div className="mb-2 flex items-center gap-2"><Selo>{ROTULOS.categoriaProduto[a.categoria]}</Selo>{a.estoque <= 3 && <Selo tom="alerta">Últimas {a.estoque}</Selo>}</div>
                <h2 className="font-sans text-lg font-bold leading-snug">{a.titulo}</h2>
                <p className="mt-1 text-sm text-tinta-suave">por {a.vendedora.negocio || a.vendedora.nome}</p>
                <div className="mt-auto flex items-center justify-between pt-4">
                  <span className="font-display text-xl font-extrabold">{formatarMoeda(a.preco)}</span>
                  <Botao tamanho="sm" onClick={() => adicionar(a)}><ShoppingCart className="h-4 w-4" aria-hidden /> Adicionar</Botao>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal aberto={Boolean(aberto)} aoFechar={() => setAberto(null)} titulo={aberto?.titulo || ''}>
        {aberto && (
          <div>
            <Imagem anuncio={aberto} className="mb-4 aspect-video w-full rounded-xl" />
            <p className="whitespace-pre-line text-tinta-suave">{aberto.descricao || 'Sem descrição.'}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-tinta-fraca">Vendedora</dt><dd className="font-semibold">{aberto.vendedora.nome}</dd></div>
              <div><dt className="text-tinta-fraca">Disponível</dt><dd className="font-semibold">{aberto.estoque} {aberto.tipo === 'servico' ? 'vagas' : 'unidades'}</dd></div>
            </dl>
            <div className="mt-6 flex items-center justify-between">
              <span className="font-display text-2xl font-extrabold">{formatarMoeda(aberto.preco)}</span>
              <Botao onClick={() => adicionar(aberto)}><ShoppingCart className="h-4 w-4" aria-hidden /> Adicionar ao carrinho</Botao>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
