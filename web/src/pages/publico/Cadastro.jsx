import { ShoppingBag, Store } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Botao, Entrada } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { MolduraAuth } from './Entrar'

const TIPOS = [
  { valor: 'empreendedora', titulo: 'Quero empreender', texto: 'Diagnóstico, trilhas, mentorias e minha loja', icone: Store },
  { valor: 'cliente', titulo: 'Quero comprar', texto: 'Apoiar negócios de mulheres da região', icone: ShoppingBag },
]

export default function Cadastro() {
  const { usuario, cadastrar } = useAuth()
  const [campos, setCampos] = useState({ nome: '', email: '', telefone: '', senha: '', tipo: 'empreendedora' })
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Após o cadastro, o próprio redirecionamento leva ao próximo passo do fluxograma.
  if (usuario) return <Navigate to={usuario.tipo === 'empreendedora' && !usuario.perfil?.completo ? '/app/perfil' : usuario.tipo === 'cliente' ? '/marketplace' : '/app'} replace />
  const mudar = (c) => (e) => setCampos({ ...campos, [c]: e.target.value })

  async function enviar(e) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await cadastrar(campos)
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <MolduraAuth titulo="Crie sua conta" subtitulo="É gratuito. Você pode completar o restante depois.">
      <form onSubmit={enviar} className="space-y-4" noValidate>
        {erro && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{erro}</p>}
        <fieldset>
          <legend className="rotulo">Como você quer usar a plataforma?</legend>
          <div className="grid grid-cols-2 gap-3">
            {TIPOS.map(({ valor, titulo, texto, icone: Icone }) => (
              <label key={valor} className={`cursor-pointer rounded-xl border-2 p-3 transition ${campos.tipo === valor ? 'border-terracota bg-terracota-claro/50' : 'border-areia bg-white hover:border-tinta-fraca'}`}>
                <input type="radio" name="tipo" value={valor} checked={campos.tipo === valor} onChange={mudar('tipo')} className="sr-only" />
                <Icone className="h-5 w-5 text-terracota" aria-hidden />
                <span className="mt-2 block font-semibold">{titulo}</span>
                <span className="block text-xs text-tinta-suave">{texto}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Entrada rotulo="Nome completo" autoComplete="name" required value={campos.nome} onChange={mudar('nome')} />
        <Entrada rotulo="E-mail" type="email" autoComplete="email" required value={campos.email} onChange={mudar('email')} />
        <Entrada rotulo="WhatsApp (opcional)" type="tel" autoComplete="tel" placeholder="(88) 90000-0000" value={campos.telefone} onChange={mudar('telefone')} />
        <Entrada rotulo="Senha" type="password" autoComplete="new-password" required dica="Mínimo de 8 caracteres, com letras e números." value={campos.senha} onChange={mudar('senha')} />
        <Botao type="submit" className="w-full" tamanho="lg" carregando={enviando}>Criar conta</Botao>
        <p className="text-xs text-tinta-fraca">Seus dados são usados apenas para o funcionamento da plataforma. Senhas são armazenadas de forma criptografada.</p>
      </form>
      <p className="mt-6 text-center text-tinta-suave">Já tem conta? <Link to="/entrar" className="font-semibold text-terracota hover:underline">Entrar</Link></p>
    </MolduraAuth>
  )
}
