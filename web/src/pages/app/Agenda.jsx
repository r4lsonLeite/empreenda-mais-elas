import { CalendarPlus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Botao, Cabecalho, Cartao, Carregando, Entrada, ErroCarga, Selecao, Selo, Vazio } from '../../components/ui'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { formatarHorario } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

const DURACOES = { 30: '30 minutos', 45: '45 minutos', 60: '1 hora', 90: '1h30' }

function amanha() {
  const d = new Date(Date.now() + 86400000)
  return d.toISOString().slice(0, 10)
}

export default function Agenda() {
  const aviso = useAviso()
  const { dados, carregando, erro, recarregar } = useDados('/mentorias/agenda', [])
  const [form, setForm] = useState({ data: amanha(), hora: '14:00', duracao: '60' })
  const [salvando, setSalvando] = useState(false)

  async function criar(e) {
    e.preventDefault()
    const inicio = new Date(`${form.data}T${form.hora}`)
    const fim = new Date(inicio.getTime() + Number(form.duracao) * 60000)
    setSalvando(true)
    try {
      await api.post('/mentorias/agenda', { inicio: inicio.toISOString(), fim: fim.toISOString() })
      aviso.sucesso('Horário disponibilizado.')
      recarregar()
    } catch (erro2) {
      aviso.erro(erro2)
    } finally {
      setSalvando(false)
    }
  }

  async function remover(id) {
    try {
      await api.del(`/mentorias/agenda/${id}`)
      recarregar()
    } catch (erro2) {
      aviso.erro(erro2)
    }
  }

  return (
    <>
      <Cabecalho titulo="Minha agenda" subtitulo="Abra horários para que as empreendedoras possam reservar uma sessão com você." />
      <Cartao className="mb-6">
        <form onSubmit={criar} className="grid gap-4 sm:grid-cols-4 sm:items-end">
          <Entrada rotulo="Data" type="date" min={new Date().toISOString().slice(0, 10)} value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} required />
          <Entrada rotulo="Início" type="time" value={form.hora} onChange={(e) => setForm({ ...form, hora: e.target.value })} required />
          <Selecao rotulo="Duração" opcoes={DURACOES} value={form.duracao} onChange={(e) => setForm({ ...form, duracao: e.target.value })} />
          <Botao type="submit" carregando={salvando}><CalendarPlus className="h-4 w-4" aria-hidden /> Abrir horário</Botao>
        </form>
        <p className="mt-2 text-xs text-tinta-fraca">Horários não podem se sobrepor. O link da sala (Jitsi) é gerado automaticamente quando alguém reserva.</p>
      </Cartao>
      {carregando ? <Carregando /> : erro ? <ErroCarga erro={erro} tentar={recarregar} /> : dados.length === 0 ? (
        <Vazio icone={CalendarPlus} titulo="Nenhum horário aberto" texto="Use o formulário acima para disponibilizar sua agenda." />
      ) : (
        <Cartao className="!p-0">
          <ul className="divide-y divide-areia/70">
            {dados.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="font-medium">{formatarHorario(h.inicio, h.fim)}</span>
                <span className="flex items-center gap-3">
                  <Selo tom={h.disponivel ? 'sucesso' : 'destaque'}>{h.disponivel ? 'Livre' : 'Reservado'}</Selo>
                  {h.disponivel && <button type="button" onClick={() => remover(h.id)} className="rounded p-1.5 text-tinta-fraca hover:bg-red-50 hover:text-red-700" aria-label="Remover horário"><Trash2 className="h-4 w-4" /></button>}
                </span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}
    </>
  )
}
