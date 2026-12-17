import { useCallback, useEffect, useState } from 'react'
import { api } from './api'

/** Carrega dados de um endpoint GET e expõe { dados, erro, carregando, recarregar }. */
export function useDados(caminho, inicial = null) {
  const [estado, setEstado] = useState({ dados: inicial, erro: null, carregando: Boolean(caminho) })

  const recarregar = useCallback(async () => {
    if (!caminho) return
    setEstado((e) => ({ ...e, carregando: true }))
    try {
      const dados = await api.get(caminho)
      setEstado({ dados, erro: null, carregando: false })
    } catch (erro) {
      setEstado((e) => ({ ...e, erro, carregando: false }))
    }
  }, [caminho])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  return { ...estado, recarregar }
}
