import { CalendarClock, ExternalLink, Star, Video, XCircle } from 'lucide-react'
import { useState } from 'react'
import { AreaTexto, Botao, Cabecalho, Cartao, Carregando, Entrada, ErroCarga, Modal, Selo, tomStatus, Vazio } from '../../components/ui'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { formatarHorario, iniciais, ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

function Estrelas({ valor, aoEscolher }) {
  return (
    <div className="flex gap-1" role={aoEscolher ? 'radiogroup' : undefined} aria-label="Nota">
      {[1, 2, 3, 4, 5].map((n) => {
        const cheia = n <= valor
        const icone = <Star className={`h-6 w-6 ${cheia ? 'fill-terracota text-terracota' : 'text-areia'}`} aria-hidden />
        return aoEscolher
          ? <button key={n} type="button" role="radio" aria-checked={valor === n} aria-label={`${n} de 5`} onClick={() => aoEscolher(n)}>{icone}</button>
          : <span key={n}>{icone}</span>
      })}
    </div>
  )
}

export function CartaoSessao({ s, papel, acoes }) {
  const outra = papel === 'mentora' ? s.empreendedora : s.mentora
  return (
    <Cartao>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm text-tinta-suave">{formatarHorario(s.inicio, s.fim)}</p>
          <h3 className="font-sans text-lg font-bold">{s.tema}</h3>
          <p className="text-sm text-tinta-suave">{papel === 'mentora' ? 'Empreendedora' : 'Mentora'}: {outra.nome}</p>
        </div>
        <Selo tom={tomStatus(s.status)}>{ROTULOS.mentoria[s.status]}</Selo>
      </div>
      {s.link_sala && (
        <a href={s.link_sala} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-lg bg-salvia px-4 py-2 text-sm font-semibold text-white hover:bg-salvia-escuro">
          <Video className="h-4 w-4" aria-hidden /> Entrar na sala <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </a>
      )}
      {s.anotacoes && (
        <div className="mt-4 rounded-lg bg-creme p-4 text-sm">
          <p className="font-semibold">Anotações da sessão</p>
          <p className="mt-1 whitespace-pre-line text-tinta-suave">{s.anotacoes}</p>
          {s.proximos_passos && <><p className="mt-3 font-semibold">Próximos passos</p><p className="mt-1 whitespace-pre-line text-tinta-suave">{s.proximos_passos}</p></>}
        </div>
      )}
      {s.avaliacao && (
        <div className="mt-3 flex items-center gap-3 text-sm"><Estrelas valor={s.avaliacao.nota} />{s.avaliacao.comentario && <span className="text-tinta-suave">“{s.avaliacao.comentario}”</span>}</div>
      )}
      {acoes && <div className="mt-4 flex flex-wrap gap-2">{acoes}</div>}
    </Cartao>
  )
}

export default function Mentorias() {
  const aviso = useAviso()
  const mentoras = useDados('/mentorias/mentoras', [])
  const sessoes = useDados('/mentorias', [])
  const [reserva, setReserva] = useState(null) // { mentora, horario }
  const [tema, setTema] = useState('')
  const [avaliando, setAvaliando] = useState(null)
  const [nota, setNota] = useState(5)
  const [comentario, setComentario] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function agendar(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      await api.post('/mentorias', { id_agenda: reserva.horario.id, tema })
      aviso.sucesso('Mentoria agendada! O link da sala está na sua lista.')
      setReserva(null)
      setTema('')
      mentoras.recarregar()
      sessoes.recarregar()
    } catch (erro) {
      aviso.erro(erro)
    } finally {
      setEnviando(false)
    }
  }

  async function cancelar(s) {
    if (!window.confirm('Cancelar esta mentoria? O horário volta a ficar livre.')) return
    try {
      await api.post(`/mentorias/${s.id}/cancelar`)
      aviso.sucesso('Mentoria cancelada.')
      sessoes.recarregar()
      mentoras.recarregar()
    } catch (erro) {
      aviso.erro(erro)
    }
  }

  async function avaliar(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      await api.post(`/mentorias/${avaliando.id}/avaliacao`, { nota, comentario })
      aviso.sucesso('Obrigada pela avaliação!')
      setAvaliando(null)
      setComentario('')
      sessoes.recarregar()
    } catch (erro) {
      aviso.erro(erro)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Cabecalho titulo="Mentorias" subtitulo="Converse com mulheres experientes sobre os desafios do seu negócio. As sessões são online e gratuitas." />

      <section aria-labelledby="minhas">
        <h2 id="minhas" className="mb-3 text-xl font-bold">Minhas mentorias</h2>
        {sessoes.carregando ? <Carregando /> : sessoes.erro ? <ErroCarga erro={sessoes.erro} tentar={sessoes.recarregar} /> : sessoes.dados.length === 0 ? (
          <Vazio icone={CalendarClock} titulo="Nenhuma mentoria ainda" texto="Escolha uma mentora abaixo e reserve um horário livre." />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {sessoes.dados.map((s) => (
              <CartaoSessao key={s.id} s={s} papel="empreendedora" acoes={<>
                {s.status === 'agendada' && <Botao variante="fantasma" tamanho="sm" onClick={() => cancelar(s)}><XCircle className="h-4 w-4" aria-hidden /> Cancelar</Botao>}
                {s.status === 'concluida' && !s.avaliacao && <Botao tamanho="sm" onClick={() => { setAvaliando(s); setNota(5) }}><Star className="h-4 w-4" aria-hidden /> Avaliar mentora</Botao>}
              </>} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="mentoras" className="mt-10">
        <h2 id="mentoras" className="mb-3 text-xl font-bold">Mentoras disponíveis</h2>
        {mentoras.carregando ? <Carregando /> : mentoras.erro ? <ErroCarga erro={mentoras.erro} tentar={mentoras.recarregar} /> : (
          <div className="grid gap-4 lg:grid-cols-2">
            {mentoras.dados.map((m) => (
              <Cartao key={m.id}>
                <div className="flex gap-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-salvia-claro font-display text-lg font-extrabold text-salvia-escuro">{iniciais(m.nome)}</span>
                  <div className="min-w-0">
                    <h3 className="font-sans text-lg font-bold">{m.nome}</h3>
                    <p className="text-sm font-medium text-terracota">{m.especialidades}</p>
                    <p className="mt-1 text-sm text-tinta-suave">{m.descricao}</p>
                    <p className="mt-1 text-xs text-tinta-fraca">{m.avaliacoes ? `★ ${m.nota_media} · ${m.avaliacoes} avaliações` : 'Ainda sem avaliações'}</p>
                  </div>
                </div>
                <p className="mt-4 text-sm font-semibold">Horários livres</p>
                {m.horarios.length ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.horarios.slice(0, 8).map((h) => (
                      <button key={h.id} type="button" onClick={() => setReserva({ mentora: m, horario: h })} className="rounded-lg border border-areia bg-creme px-3 py-1.5 text-sm font-medium hover:border-terracota hover:bg-terracota-claro/40">
                        {formatarHorario(h.inicio, h.fim)}
                      </button>
                    ))}
                  </div>
                ) : <p className="mt-1 text-sm text-tinta-fraca">Sem horários livres no momento.</p>}
              </Cartao>
            ))}
          </div>
        )}
      </section>

      <Modal aberto={Boolean(reserva)} aoFechar={() => setReserva(null)} titulo="Agendar mentoria">
        {reserva && (
          <form onSubmit={agendar} className="space-y-4">
            <p className="text-tinta-suave">Com <strong className="text-tinta">{reserva.mentora.nome}</strong> em {formatarHorario(reserva.horario.inicio, reserva.horario.fim)}.</p>
            <Entrada rotulo="Sobre o que você quer conversar?" placeholder="Ex.: como precificar meus doces" value={tema} onChange={(e) => setTema(e.target.value)} required minLength={3} maxLength={160} />
            <Botao type="submit" className="w-full" carregando={enviando}>Confirmar agendamento</Botao>
          </form>
        )}
      </Modal>

      <Modal aberto={Boolean(avaliando)} aoFechar={() => setAvaliando(null)} titulo="Avaliar mentoria">
        <form onSubmit={avaliar} className="space-y-4">
          <p className="text-tinta-suave">Como foi a sessão “{avaliando?.tema}”?</p>
          <Estrelas valor={nota} aoEscolher={setNota} />
          <AreaTexto rotulo="Comentário (opcional)" value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={1000} />
          <Botao type="submit" className="w-full" carregando={enviando}>Enviar avaliação</Botao>
        </form>
      </Modal>
    </>
  )
}
