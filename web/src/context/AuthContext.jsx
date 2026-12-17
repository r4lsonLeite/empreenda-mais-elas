import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, definirAoExpirarSessao } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [carregando, setCarregando] = useState(true)

  const recarregar = useCallback(async () => {
    try {
      const dados = await api.get('/auth/me')
      setUsuario(dados.usuario)
      return dados.usuario
    } catch {
      setUsuario(null)
      return null
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    definirAoExpirarSessao(() => setUsuario(null))
    let ativo = true
    api.get('/auth/me')
      .then((dados) => ativo && setUsuario(dados.usuario))
      .catch(() => ativo && setUsuario(null))
      .finally(() => ativo && setCarregando(false))
    return () => { ativo = false }
  }, [])

  const valor = useMemo(() => ({
    usuario,
    carregando,
    recarregar,
    setUsuario,
    async entrar(email, senha) {
      const dados = await api.post('/auth/login', { email, senha })
      setUsuario(dados.usuario)
      return dados.usuario
    },
    async cadastrar(campos) {
      const dados = await api.post('/auth/cadastro', campos)
      setUsuario(dados.usuario)
      return dados.usuario
    },
    async sair() {
      try { await api.post('/auth/logout') } finally { setUsuario(null) }
    },
  }), [usuario, carregando, recarregar])

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
