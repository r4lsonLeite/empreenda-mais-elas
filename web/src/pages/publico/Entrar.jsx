import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Botao, Entrada } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import heroi from '../../assets/hero.jpg'

export function MolduraAuth({ titulo, subtitulo, children }) {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-8 lg:grid-cols-2 lg:py-16">
      <div className="relative hidden overflow-hidden rounded-[2rem] lg:block">
        <img src={heroi} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-creme/95 via-creme/50 to-transparent" />
        <div className="relative p-10">
          <p className="titulo-poster text-5xl">O sucesso é construído juntas.</p>
          <p className="mt-4 text-lg text-tinta-suave">Junte-se à comunidade que eleva mulheres empreendedoras.</p>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md self-center">
        <h1 className="text-3xl font-extrabold">{titulo}</h1>
        <p className="mt-2 text-tinta-suave">{subtitulo}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  )
}

export default function Entrar() {
  const { usuario, entrar } = useAuth()
  const local = useLocation()
  const [campos, setCampos] = useState({ email: '', senha: '' })
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to={local.state?.de || (usuario.tipo === 'admin' ? '/admin' : '/app')} replace />

  async function enviar(e) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await entrar(campos.email, campos.senha)
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <MolduraAuth titulo="Bem-vinda de volta" subtitulo="Acesse sua conta para continuar.">
      <form onSubmit={enviar} className="space-y-4" noValidate>
        {erro && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{erro}</p>}
        <Entrada rotulo="E-mail" type="email" autoComplete="email" required value={campos.email} onChange={(e) => setCampos({ ...campos, email: e.target.value })} />
        <Entrada rotulo="Senha" type="password" autoComplete="current-password" required value={campos.senha} onChange={(e) => setCampos({ ...campos, senha: e.target.value })} />
        <Botao type="submit" className="w-full" tamanho="lg" carregando={enviando}>Entrar</Botao>
      </form>
      <p className="mt-6 text-center text-tinta-suave">Ainda não tem conta? <Link to="/cadastro" className="font-semibold text-terracota hover:underline">Cadastre-se grátis</Link></p>
    </MolduraAuth>
  )
}
