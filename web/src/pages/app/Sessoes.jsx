import { CalendarClock, CheckCircle2, Play, XCircle } from 'lucide-react'
import { useState } from 'react'
import { AreaTexto, Botao, Cabecalho, Carregando, ErroCarga, Modal, Vazio } from '../../components/ui'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { useDados } from '../../lib/useDados'
import { CartaoSessao } from './Mentorias'

export default function Sessoes() {
  const aviso = useAviso()
  const { dados, carregando, erro, recarregar } = useDados('/mentorias', [])
  const [registrando, setRegistrando] = useState(null)
  const [notas, setNotas] = useState({ anotacoes: '', proximos_passos: '' })
  const [salvando, setSalvando] = useState(false)

  async function acao(s, caminho, msg) {
    try {
      await api.post(`/mentorias/${s.id}/${caminho}`)
      aviso.sucesso(msg)
      recarregar()
    } catch (e) {
      aviso.erro(e)
    }
  }

  async function concluir(e) {
    e.preventDefault()
    setSalvando(true)
    try {
      await api.post(`/mentorias/${registrando.id}/concluir`, notas)
      aviso.sucesso('Sessão registrada. A empreendedora foi notificada.')
      setRegistrando(null)
      setNotas({ anotacoes: '', proximos_passos: '' })
      recarregar()
    } catch (erro2) {
      aviso.erro(erro2)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <Cabecalho titulo="Sessões" subtitulo="Conduza as mentorias e registre anotações e próximos passos." />
      {carregando ? <Carregando /> : erro ? <ErroCarga erro={erro} tentar={recarregar} /> : dados.length === 0 ? (
        <Vazio icone={CalendarClock} titulo="Nenhuma sessão ainda" texto="Quando uma empreendedora reservar um horário, a sessão aparece aqui." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {dados.map((s) => (
            <CartaoSessao key={s.id} s={s} papel="mentora" acoes={<>
              {s.status === 'agendada' && <Botao tamanho="sm" variante="salvia" onClick={() => acao(s, 'iniciar', 'Sessão iniciada.')}><Play className="h-4 w-4" aria-hidden /> Iniciar</Botao>}
              {['agendada', 'em_andamento'].includes(s.status) && <Botao tamanho="sm" onClick={() => setRegistrando(s)}><CheckCircle2 className="h-4 w-4" aria-hidden /> Registrar e concluir</Botao>}
              {s.status === 'agendada' && <Botao tamanho="sm" variante="fantasma" onClick={() => window.confirm('Cancelar esta sessão?') && acao(s, 'cancelar', 'Sessão cancelada.')}><XCircle className="h-4 w-4" aria-hidden /> Cancelar</Botao>}
            </>} />
          ))}
        </div>
      )}
      <Modal aberto={Boolean(registrando)} aoFechar={() => setRegistrando(null)} titulo="Registrar sessão" largura="max-w-xl">
        <form onSubmit={concluir} className="space-y-4">
          <AreaTexto rotulo="Anotações da sessão" rows={5} value={notas.anotacoes} onChange={(e) => setNotas({ ...notas, anotacoes: e.target.value })} required minLength={5} />
          <AreaTexto rotulo="Próximos passos para a empreendedora" rows={3} value={notas.proximos_passos} onChange={(e) => setNotas({ ...notas, proximos_passos: e.target.value })} />
          <Botao type="submit" className="w-full" carregando={salvando}>Concluir sessão</Botao>
        </form>
      </Modal>
    </>
  )
}
