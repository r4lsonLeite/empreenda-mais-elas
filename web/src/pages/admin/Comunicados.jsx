import { Send } from 'lucide-react'
import { useState } from 'react'
import { AreaTexto, Botao, Cabecalho, Cartao, Carregando, Entrada, Selecao, Selo } from '../../components/ui'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { formatarData } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

const DESTINOS = { todas: 'Todas as usuárias', empreendedora: 'Empreendedoras', cliente: 'Clientes', mentora: 'Mentoras' }
const CANAIS = { app: 'Na plataforma', email: 'E-mail (simulado)', whatsapp: 'WhatsApp (simulado)' }

export default function Comunicados() {
  const aviso = useAviso()
  const historico = useDados('/admin/comunicados', [])
  const [form, setForm] = useState({ destino: 'todas', canal: 'app', titulo: '', conteudo: '' })
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      const r = await api.post('/admin/comunicados', form)
      aviso.sucesso(`Comunicado enviado para ${r.enviadas} usuárias.`)
      setForm({ ...form, titulo: '', conteudo: '' })
      historico.recarregar()
    } catch (erro) {
      aviso.erro(erro)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Cabecalho titulo="Comunicados" subtitulo="Envie avisos e acompanhe o registro de notificações (canal, conteúdo e status de envio)." />
      <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <Cartao>
          <form onSubmit={enviar} className="space-y-3">
            <Selecao rotulo="Público" opcoes={DESTINOS} value={form.destino} onChange={(e) => setForm({ ...form, destino: e.target.value })} />
            <Selecao rotulo="Canal" opcoes={CANAIS} value={form.canal} onChange={(e) => setForm({ ...form, canal: e.target.value })} dica="E-mail e WhatsApp ficam registrados como simulados nesta versão." />
            <Entrada rotulo="Título" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} required minLength={3} maxLength={160} />
            <AreaTexto rotulo="Mensagem" rows={5} value={form.conteudo} onChange={(e) => setForm({ ...form, conteudo: e.target.value })} required minLength={3} maxLength={2000} />
            <Botao type="submit" className="w-full" carregando={enviando}><Send className="h-4 w-4" aria-hidden /> Enviar</Botao>
          </form>
        </Cartao>
        <section aria-labelledby="hist">
          <h2 id="hist" className="mb-3 text-lg font-bold">Últimas notificações</h2>
          {historico.carregando ? <Carregando /> : (
            <div className="overflow-x-auto rounded-2xl border border-areia bg-white">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="border-b border-areia bg-creme/60 text-xs uppercase tracking-wider text-tinta-fraca">
                  <tr><th className="px-4 py-3">Para</th><th className="px-4 py-3">Título</th><th className="px-4 py-3">Canal</th><th className="px-4 py-3">Envio</th><th className="px-4 py-3">Data</th></tr>
                </thead>
                <tbody className="divide-y divide-areia/70">
                  {historico.dados.map((n) => (
                    <tr key={n.id}>
                      <td className="px-4 py-2.5">{n.usuario}</td>
                      <td className="px-4 py-2.5">{n.titulo}</td>
                      <td className="px-4 py-2.5">{CANAIS[n.canal] || n.canal}</td>
                      <td className="px-4 py-2.5"><Selo tom={n.status_envio === 'enviada' ? 'sucesso' : 'neutro'}>{n.status_envio}</Selo></td>
                      <td className="px-4 py-2.5 text-tinta-suave">{formatarData(n.data_envio, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
