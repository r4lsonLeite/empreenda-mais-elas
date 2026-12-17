import { ArrowLeft, CheckCircle2, Clock, ExternalLink } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Barra, Botao, Cartao, Carregando, ErroCarga, Selo } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

export default function Conteudo() {
  const { id } = useParams()
  const { usuario } = useAuth()
  const aviso = useAviso()
  const { dados: c, carregando, erro, recarregar } = useDados(`/aprendizagem/conteudos/${id}`)
  const [progresso, setProgresso] = useState(null)
  const [salvando, setSalvando] = useState(false)
  const podeRegistrar = usuario.tipo === 'empreendedora'

  // Ao abrir, registra que o conteúdo foi iniciado (UC Consumir Conteúdos).
  useEffect(() => {
    if (c && podeRegistrar && c.progresso.percentual === 0) {
      api.put(`/aprendizagem/conteudos/${id}/progresso`, { percentual: 10 }).then((r) => setProgresso(r.progresso)).catch(() => {})
    }
  }, [c, id, podeRegistrar])

  async function concluir() {
    setSalvando(true)
    try {
      const r = await api.put(`/aprendizagem/conteudos/${id}/progresso`, { percentual: 100 })
      setProgresso(r.progresso)
      aviso.sucesso(r.trilha_concluida ? 'Você concluiu a trilha inteira! 🎉' : 'Conteúdo concluído!')
    } catch (e) {
      aviso.erro(e)
    } finally {
      setSalvando(false)
    }
  }

  if (carregando) return <Carregando />
  if (erro) return <ErroCarga erro={erro} tentar={recarregar} />
  const atual = progresso || c.progresso

  return (
    <article className="mx-auto max-w-3xl">
      <Link to={usuario.tipo === 'admin' ? '/admin/conteudos' : '/app/trilha'} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-tinta-suave hover:text-terracota"><ArrowLeft className="h-4 w-4" aria-hidden /> Voltar</Link>
      <div className="mb-3 flex flex-wrap gap-2"><Selo>{ROTULOS.categoriaConteudo[c.categoria]}</Selo><Selo>{ROTULOS.nivel[c.nivel]}</Selo><Selo><Clock className="h-3 w-3" aria-hidden /> {c.carga_horaria_h} h</Selo></div>
      <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{c.titulo}</h1>
      <p className="mt-2 text-lg text-tinta-suave">{c.descricao}</p>
      <Cartao className="mt-6">
        <div className="whitespace-pre-line text-[17px] leading-relaxed">{c.corpo}</div>
        {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-1 font-semibold text-terracota hover:underline">Material complementar <ExternalLink className="h-4 w-4" aria-hidden /></a>}
      </Cartao>
      {podeRegistrar && (
        <Cartao className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex-1"><p className="mb-2 text-sm font-semibold">Seu progresso: {atual.percentual}%</p><Barra valor={atual.percentual} rotulo="Progresso do conteúdo" /></div>
          {atual.status === 'concluido'
            ? <Selo tom="sucesso" className="!text-sm"><CheckCircle2 className="h-4 w-4" aria-hidden /> Concluído</Selo>
            : <Botao onClick={concluir} carregando={salvando}><CheckCircle2 className="h-4 w-4" aria-hidden /> Marcar como concluído</Botao>}
        </Cartao>
      )}
    </article>
  )
}
