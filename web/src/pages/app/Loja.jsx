import { Eye, EyeOff, Package, Pencil, Plus, Store, Trash2, Truck } from 'lucide-react'
import { useState } from 'react'
import { AreaTexto, Botao, Cabecalho, Cartao, Carregando, Entrada, ErroCarga, Modal, Selecao, Selo, tomStatus, Vazio } from '../../components/ui'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { formatarData, formatarMoeda, ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

const VAZIO = { titulo: '', descricao: '', preco: '', estoque: '1', categoria: 'alimentacao', tipo: 'produto', sku: '', imagem_url: '' }
const ROTULO_ANUNCIO = { ativo: 'Publicado', pausado: 'Pausado', esgotado: 'Esgotado' }

function Produtos() {
  const aviso = useAviso()
  const { dados, carregando, erro, recarregar } = useDados('/marketplace/loja/produtos', [])
  const [editando, setEditando] = useState(null) // null | {id?, ...campos}
  const [salvando, setSalvando] = useState(false)

  async function salvar(e) {
    e.preventDefault()
    setSalvando(true)
    const { id, ...campos } = editando
    const corpo = { ...campos, preco: String(campos.preco).replace(',', '.'), estoque: Number(campos.estoque), sku: campos.sku || null, imagem_url: campos.imagem_url || null }
    try {
      if (id) await api.put(`/marketplace/loja/produtos/${id}`, corpo)
      else await api.post('/marketplace/loja/produtos', corpo)
      aviso.sucesso(id ? 'Produto atualizado.' : 'Produto cadastrado. Agora é só publicar!')
      setEditando(null)
      recarregar()
    } catch (erro2) {
      aviso.erro(erro2)
    } finally {
      setSalvando(false)
    }
  }

  async function acao(p, tipo) {
    try {
      if (tipo === 'remover') {
        if (!window.confirm(`Remover “${p.titulo}” do catálogo?`)) return
        await api.del(`/marketplace/loja/produtos/${p.id}`)
      } else {
        await api.post(`/marketplace/loja/produtos/${p.id}/${tipo}`)
      }
      aviso.sucesso({ publicar: 'Anúncio publicado no marketplace.', pausar: 'Anúncio pausado.', remover: 'Produto removido.' }[tipo])
      recarregar()
    } catch (erro2) {
      aviso.erro(erro2)
    }
  }

  const mudar = (c) => (e) => setEditando({ ...editando, [c]: e.target.value })

  return (
    <section aria-labelledby="catalogo">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="catalogo" className="text-xl font-bold">Catálogo</h2>
        <Botao tamanho="sm" onClick={() => setEditando({ ...VAZIO })}><Plus className="h-4 w-4" aria-hidden /> Novo produto</Botao>
      </div>
      {carregando ? <Carregando /> : erro ? <ErroCarga erro={erro} tentar={recarregar} /> : dados.length === 0 ? (
        <Vazio icone={Store} titulo="Sua loja está vazia" texto="Cadastre seu primeiro produto ou serviço e publique no marketplace." acao={<Botao onClick={() => setEditando({ ...VAZIO })}>Cadastrar produto</Botao>} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-areia bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-areia bg-creme/60 text-xs uppercase tracking-wider text-tinta-fraca">
              <tr><th className="px-4 py-3">Produto</th><th className="px-4 py-3">Preço</th><th className="px-4 py-3">Estoque</th><th className="px-4 py-3">Anúncio</th><th className="px-4 py-3 text-right">Ações</th></tr>
            </thead>
            <tbody className="divide-y divide-areia/70">
              {dados.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3"><p className="font-semibold">{p.titulo}</p><p className="text-xs text-tinta-fraca">{ROTULOS.categoriaProduto[p.categoria]}{p.tipo === 'servico' && ' · serviço'}</p></td>
                  <td className="px-4 py-3 font-medium">{formatarMoeda(p.preco)}</td>
                  <td className="px-4 py-3">{p.estoque}</td>
                  <td className="px-4 py-3">{p.anuncio ? <Selo tom={tomStatus(p.anuncio.status)}>{ROTULO_ANUNCIO[p.anuncio.status]}</Selo> : <Selo>Rascunho</Selo>}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {p.anuncio?.status === 'ativo'
                        ? <Botao tamanho="sm" variante="fantasma" onClick={() => acao(p, 'pausar')}><EyeOff className="h-4 w-4" aria-hidden /> Pausar</Botao>
                        : <Botao tamanho="sm" variante="salvia" onClick={() => acao(p, 'publicar')} disabled={p.estoque < 1} title={p.estoque < 1 ? 'Sem estoque' : undefined}><Eye className="h-4 w-4" aria-hidden /> Publicar</Botao>}
                      <button type="button" className="rounded p-2 text-tinta-suave hover:bg-creme" aria-label={`Editar ${p.titulo}`} onClick={() => setEditando({ ...VAZIO, ...p, preco: String(p.preco), estoque: String(p.estoque), sku: p.sku || '', imagem_url: p.imagem_url || '', descricao: p.descricao || '' })}><Pencil className="h-4 w-4" /></button>
                      <button type="button" className="rounded p-2 text-tinta-suave hover:bg-red-50 hover:text-red-700" aria-label={`Remover ${p.titulo}`} onClick={() => acao(p, 'remover')}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal aberto={Boolean(editando)} aoFechar={() => setEditando(null)} titulo={editando?.id ? 'Editar produto' : 'Novo produto'} largura="max-w-2xl">
        {editando && (
          <form onSubmit={salvar} className="grid gap-4 sm:grid-cols-2">
            <Entrada className="sm:col-span-2" rotulo="Título" value={editando.titulo} onChange={mudar('titulo')} required minLength={3} maxLength={120} />
            <AreaTexto className="sm:col-span-2" rotulo="Descrição" value={editando.descricao} onChange={mudar('descricao')} maxLength={2000} />
            <Entrada rotulo="Preço (R$)" inputMode="decimal" placeholder="0,00" value={editando.preco} onChange={mudar('preco')} required />
            <Entrada rotulo="Estoque" type="number" min="0" value={editando.estoque} onChange={mudar('estoque')} required />
            <Selecao rotulo="Categoria" opcoes={ROTULOS.categoriaProduto} value={editando.categoria} onChange={mudar('categoria')} />
            <Selecao rotulo="Tipo" opcoes={{ produto: 'Produto', servico: 'Serviço' }} value={editando.tipo} onChange={mudar('tipo')} />
            <Entrada rotulo="Código/SKU (opcional)" value={editando.sku} onChange={mudar('sku')} />
            <Entrada rotulo="Link da imagem (opcional)" type="url" placeholder="https://…" value={editando.imagem_url} onChange={mudar('imagem_url')} />
            <Botao type="submit" className="sm:col-span-2" carregando={salvando}>Salvar</Botao>
          </form>
        )}
      </Modal>
    </section>
  )
}

function Vendas() {
  const aviso = useAviso()
  const { dados, carregando, erro, recarregar } = useDados('/marketplace/loja/vendas', [])
  async function avancar(v, status) {
    try {
      await api.post(`/marketplace/loja/vendas/${v.id}/status`, { status })
      aviso.sucesso('Status atualizado. A cliente foi notificada.')
      recarregar()
    } catch (e) {
      aviso.erro(e)
    }
  }
  return (
    <section aria-labelledby="vendas" className="mt-10">
      <h2 id="vendas" className="mb-3 text-xl font-bold">Vendas</h2>
      {carregando ? <Carregando /> : erro ? <ErroCarga erro={erro} tentar={recarregar} /> : dados.length === 0 ? (
        <Vazio icone={Package} titulo="Nenhuma venda ainda" texto="Quando alguém comprar um produto seu, o pedido aparece aqui." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {dados.map((v) => (
            <Cartao key={v.id}>
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-bold">Pedido #{v.id}</p><p className="text-sm text-tinta-suave">{v.cliente} · {formatarData(v.data_criacao, true)}</p></div>
                <Selo tom={tomStatus(v.status)}>{ROTULOS.pedido[v.status]}</Selo>
              </div>
              <ul className="mt-3 space-y-1 text-sm">{v.itens.map((i) => <li key={i.id} className="flex justify-between"><span>{i.quantidade}× {i.titulo}</span><span>{formatarMoeda(i.subtotal)}</span></li>)}</ul>
              <p className="mt-2 border-t border-areia pt-2 text-right font-bold">{formatarMoeda(v.total_vendedora)}</p>
              <p className="mt-2 text-xs text-tinta-fraca">{v.modalidade_entrega === 'entrega' ? `Entrega: ${v.endereco_entrega || 'disponível após o pagamento'}` : 'Retirada combinada com a cliente'}</p>
              <div className="mt-3 flex gap-2">
                {v.status === 'pago' && <Botao tamanho="sm" onClick={() => avancar(v, 'enviado')}><Truck className="h-4 w-4" aria-hidden /> Marcar como enviado</Botao>}
                {v.status === 'enviado' && <Botao tamanho="sm" variante="salvia" onClick={() => avancar(v, 'entregue')}>Marcar como entregue</Botao>}
                {v.status === 'aguardando_pagamento' && <p className="text-xs text-tinta-fraca">Aguardando o pagamento da cliente.</p>}
              </div>
            </Cartao>
          ))}
        </div>
      )}
    </section>
  )
}

export default function Loja() {
  return (
    <>
      <Cabecalho titulo="Minha loja" subtitulo="Monte seu catálogo, publique no marketplace e acompanhe as vendas. Anúncios só ficam visíveis com estoque disponível." />
      <Produtos />
      <Vendas />
    </>
  )
}
