import { Bell, CheckCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Botao, Cabecalho, Carregando, ErroCarga, Vazio } from '../../components/ui'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { formatarData } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

export default function Notificacoes() {
  const aviso = useAviso()
  const navegar = useNavigate()
  const { dados, carregando, erro, recarregar } = useDados('/notificacoes', { itens: [], nao_lidas: 0 })

  async function todasLidas() {
    try {
      await api.post('/notificacoes/lidas')
      recarregar()
    } catch (e) {
      aviso.erro(e)
    }
  }

  async function abrir(n) {
    if (!n.lida) await api.post(`/notificacoes/${n.id}/lida`).catch(() => {})
    if (n.link?.startsWith('/')) navegar(n.link)
    else recarregar()
  }

  return (
    <>
      <Cabecalho titulo="Notificações" subtitulo={dados.nao_lidas ? `${dados.nao_lidas} não lidas` : 'Tudo em dia.'}
        acoes={dados.nao_lidas > 0 && <Botao variante="secundario" onClick={todasLidas}><CheckCheck className="h-4 w-4" aria-hidden /> Marcar todas como lidas</Botao>} />
      {carregando ? <Carregando /> : erro ? <ErroCarga erro={erro} tentar={recarregar} /> : dados.itens.length === 0 ? (
        <Vazio icone={Bell} titulo="Nenhuma notificação" texto="Avisos sobre mentorias, pedidos e novidades aparecem aqui." />
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-areia bg-white">
          {dados.itens.map((n) => (
            <li key={n.id} className="border-b border-areia/70 last:border-0">
              <button type="button" onClick={() => abrir(n)} className={`flex w-full gap-3 px-5 py-4 text-left hover:bg-creme ${n.lida ? '' : 'bg-terracota-claro/25'}`}>
                <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${n.lida ? 'bg-transparent' : 'bg-terracota'}`} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{n.titulo}{!n.lida && <span className="sr-only"> (não lida)</span>}</span>
                  <span className="block text-sm text-tinta-suave">{n.conteudo}</span>
                  <span className="mt-1 block text-xs text-tinta-fraca">{formatarData(n.data_envio, true)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
