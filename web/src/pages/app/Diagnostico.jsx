import { ClipboardCheck, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Barra, BarrasHorizontais, Botao, Cabecalho, Cartao, Carregando, ErroCarga, Selo } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { formatarData, ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

function Resultado({ d, dimensoes, refazer }) {
  const navegar = useNavigate()
  const aviso = useAviso()
  const [gerando, setGerando] = useState(false)
  async function gerar() {
    setGerando(true)
    try {
      await api.post('/aprendizagem/trilha/gerar')
      navegar('/app/trilha')
    } catch (e) {
      aviso.erro(e)
    } finally {
      setGerando(false)
    }
  }
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <Cartao className="text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-tinta-fraca">Sua pontuação</p>
        <p className="mt-2 font-display text-6xl font-extrabold">{d.score}<span className="text-2xl text-tinta-fraca">/100</span></p>
        <Selo tom="destaque" className="mt-3 !text-sm">Nível {ROTULOS.nivel[d.nivel]}</Selo>
        <p className="mt-4 text-xs text-tinta-fraca">Respondido em {formatarData(d.data_aplicacao)}</p>
        <div className="mt-6 space-y-2">
          <Botao className="w-full" onClick={gerar} carregando={gerando}>Gerar minha trilha</Botao>
          <Botao className="w-full" variante="fantasma" onClick={refazer}><RotateCcw className="h-4 w-4" aria-hidden /> Refazer diagnóstico</Botao>
        </div>
      </Cartao>
      <div className="space-y-6">
        <Cartao>
          <h2 className="mb-4 text-lg font-bold">Pontuação por área</h2>
          <BarrasHorizontais dados={Object.entries(d.dimensoes).map(([k, v]) => ({ rotulo: dimensoes[k], valor: v }))} formatar={(v) => `${v}%`} maximo={100} />
        </Cartao>
        <Cartao>
          <h2 className="text-lg font-bold">Recomendações para você</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-tinta-suave">{d.recomendacoes.map((r) => <li key={r}>{r}</li>)}</ul>
          <p className="mt-4 text-sm text-tinta-suave">Veja também os <Link to="/app/parceiros" className="font-semibold text-terracota hover:underline">parceiros e opções de crédito</Link> indicados para o seu nível.</p>
        </Cartao>
      </div>
    </div>
  )
}

export default function Diagnostico() {
  const { usuario } = useAuth()
  const aviso = useAviso()
  const q = useDados('/aprendizagem/diagnostico/questionario')
  const hist = useDados('/aprendizagem/diagnosticos', [])
  const [respostas, setRespostas] = useState({})
  const [refazendo, setRefazendo] = useState(false)
  const [enviando, setEnviando] = useState(false)

  if (q.carregando || hist.carregando) return <Carregando />
  if (q.erro) return <ErroCarga erro={q.erro} tentar={q.recarregar} />
  const ultimo = hist.dados[0]
  const total = q.dados.questoes.length
  const respondidas = Object.keys(respostas).length

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      await api.post('/aprendizagem/diagnosticos', { respostas })
      await hist.recarregar()
      setRefazendo(false)
      setRespostas({})
      aviso.sucesso('Diagnóstico concluído!')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (erro) {
      aviso.erro(erro)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Cabecalho titulo="Diagnóstico do negócio" subtitulo="Responda com sinceridade — não existe resposta errada. O resultado define sua trilha e as ofertas indicadas." />
      {!usuario.perfil?.completo && (
        <p className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          Dica: <Link to="/app/perfil" className="font-semibold underline">complete seu perfil</Link> (setor e estágio) para poder gerar a trilha depois.
        </p>
      )}
      {ultimo && !refazendo ? (
        <Resultado d={ultimo} dimensoes={q.dados.dimensoes} refazer={() => setRefazendo(true)} />
      ) : (
        <form onSubmit={enviar} className="space-y-4">
          <div className="sticky top-[61px] z-10 -mx-4 bg-creme/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:px-0">
            <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{respondidas} de {total} respondidas</span></div>
            <Barra valor={(respondidas / total) * 100} rotulo="Perguntas respondidas" />
          </div>
          {q.dados.questoes.map((questao, i) => (
            <Cartao key={questao.id}>
              <fieldset>
                <legend className="mb-3 font-semibold">
                  <span className="mr-2 text-tinta-fraca">{i + 1}.</span>{questao.texto}
                  <span className="ml-2 align-middle"><Selo>{q.dados.dimensoes[questao.dimensao]}</Selo></span>
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {questao.opcoes.map((o) => (
                    <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 px-3 py-2.5 text-[15px] transition ${respostas[questao.id] === o.id ? 'border-terracota bg-terracota-claro/40' : 'border-areia hover:border-tinta-fraca'}`}>
                      <input type="radio" name={questao.id} value={o.id} checked={respostas[questao.id] === o.id} onChange={() => setRespostas({ ...respostas, [questao.id]: o.id })} className="accent-terracota" />
                      {o.texto}
                    </label>
                  ))}
                </div>
              </fieldset>
            </Cartao>
          ))}
          <div className="flex gap-3">
            <Botao type="submit" tamanho="lg" disabled={respondidas < total} carregando={enviando}><ClipboardCheck className="h-5 w-5" aria-hidden /> Ver meu resultado</Botao>
            {ultimo && <Botao variante="fantasma" onClick={() => setRefazendo(false)}>Cancelar</Botao>}
          </div>
        </form>
      )}
    </>
  )
}
