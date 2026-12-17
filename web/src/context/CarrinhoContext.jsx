import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const CarrinhoContext = createContext(null)
const CHAVE = 'ema_carrinho'

// O carrinho guarda apenas ids, títulos e quantidades (nada sensível). Preço e estoque
// são sempre conferidos pelo servidor ao criar o pedido.
export function CarrinhoProvider({ children }) {
  const [itens, setItens] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CHAVE)) || [] } catch { return [] }
  })

  useEffect(() => { localStorage.setItem(CHAVE, JSON.stringify(itens)) }, [itens])

  const valor = useMemo(() => ({
    itens,
    quantidadeTotal: itens.reduce((s, i) => s + i.quantidade, 0),
    subtotal: itens.reduce((s, i) => s + i.preco * i.quantidade, 0),
    adicionar(anuncio, quantidade = 1) {
      setItens((atual) => {
        const existente = atual.find((i) => i.id === anuncio.id)
        if (existente) {
          return atual.map((i) => (i.id === anuncio.id ? { ...i, quantidade: Math.min(i.quantidade + quantidade, anuncio.estoque) } : i))
        }
        return [...atual, { id: anuncio.id, titulo: anuncio.titulo, preco: anuncio.preco, estoque: anuncio.estoque, vendedora: anuncio.vendedora?.nome, quantidade }]
      })
    },
    alterar(id, quantidade) {
      setItens((atual) => atual.map((i) => (i.id === id ? { ...i, quantidade: Math.max(1, Math.min(quantidade, i.estoque || 99)) } : i)))
    },
    remover(id) { setItens((atual) => atual.filter((i) => i.id !== id)) },
    limpar() { setItens([]) },
  }), [itens])

  return <CarrinhoContext.Provider value={valor}>{children}</CarrinhoContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCarrinho = () => useContext(CarrinhoContext)
