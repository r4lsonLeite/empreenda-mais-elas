import { CheckCircle2, Circle, Clock, GraduationCap, PlayCircle, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Barra, Botao, Cabecalho, Cartao, Carregando, ErroCarga, Selo, Vazio } from '../../components/ui'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

const ICONE_STATUS = { concluido: CheckCircle2, em_andamento: PlayCircle, nao_iniciado: Circle }

export default function Trilha() {
  const aviso = useAviso()
  const { dados, carregando, erro, recarregar } = useDados('/aprendizagem/trilha')
  const [gerando, setGerando] = useState(false)

  async function gerar() {
    setGerando(true)
    try {
      await api.post('/aprendizagem/trilha/gerar')
      await recarregar()
      aviso.sucesso('Trilha gerada com base no seu diagnóstico mais recente.')
    } catch (e) {
      aviso.erro(e)
    } finally {
      setGerando(false)
    }
  }

  if (carregando) return <Carregando />
  if (erro) return <ErroCarga erro={erro} tentar={recarregar} />
  const t = dados.trilha
  if (!t) {
    return (
      <>
        <Cabecalho titulo="Minha trilha" />
        <Vazio icone={GraduationCap} titulo="Você ainda não tem uma trilha" texto="A trilha é montada a partir do seu diagnóstico e do seu perfil."
          acao={<div className="flex flex-wrap justify-center gap-2"><Botao onClick={gerar} carregando={gerando}>Gerar trilha</Botao><Link to="/app/diagnostico" className="rounded-lg border border-areia bg-white px-4 py-2.5 font-semibold">Fazer diagnóstico</Link></div>} />
      </>
    )
  }

  return (
    <>
      <Cabecalho
        titulo={`Trilha ${t.tipo === 'acelerada' ? 'acelerada' : 'inicial'}`}
        subtitulo={t.tipo === 'acelerada' ? 'Cursos avançados para quem já tem negócio ativo, com foco em crescer e vender mais.' : 'Alfabetização digital e modelo de negócio, passo a passo, para tirar a ideia do papel.'}
        acoes={<Botao variante="secundario" onClick={gerar} carregando={gerando}><Sparkles className="h-4 w-4" aria-hidden /> Gerar novamente</Botao>}
      />
      <Cartao className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold">{t.concluidos} de {t.total} conteúdos concluídos</p>
          {t.status === 'concluida' ? <Selo tom="sucesso">Trilha concluída 🎉</Selo> : <span className="font-display text-2xl font-extrabold">{t.percentual}%</span>}
        </div>
        <Barra valor={t.percentual} rotulo="Progresso dos conteúdos obrigatórios" className="mt-3" />
        {t.status === 'concluida' && <p className="mt-3 text-sm text-tinta-suave">Parabéns! <Link to="/app/diagnostico" className="font-semibold text-terracota hover:underline">Refaça o diagnóstico</Link> para medir sua evolução e receber uma nova trilha.</p>}
      </Cartao>

      <ol className="relative space-y-3 border-l-2 border-areia pl-6 sm:ml-3">
        {t.itens.map((item) => {
          const Icone = ICONE_STATUS[item.progresso.status]
          return (
            <li key={item.id} className="relative">
              <Icone className={`absolute -left-[37px] top-5 h-6 w-6 rounded-full bg-creme ${item.progresso.status === 'concluido' ? 'text-salvia' : item.progresso.status === 'em_andamento' ? 'text-terracota' : 'text-tinta-fraca'}`} aria-hidden />
              <Link to={`/app/conteudos/${item.conteudo.id}`} className="cartao block p-5 transition hover:border-terracota">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-tinta-fraca">ETAPA {item.ordem}</span>
                  <Selo>{ROTULOS.categoriaConteudo[item.conteudo.categoria]}</Selo>
                  <Selo tom={item.obrigatorio ? 'destaque' : 'neutro'}>{item.obrigatorio ? 'Obrigatório' : 'Opcional'}</Selo>
                </div>
                <h2 className="mt-2 font-sans text-lg font-bold">{item.conteudo.titulo}</h2>
                <p className="text-sm text-tinta-suave">{item.conteudo.descricao}</p>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-tinta-fraca">
                  <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden /> {item.conteudo.carga_horaria_h} h</span>
                  <span>{item.meta}</span>
                  <span className="ml-auto font-semibold text-tinta-suave">{item.progresso.percentual}%</span>
                </div>
              </Link>
            </li>
          )
        })}
      </ol>
    </>
  )
}
