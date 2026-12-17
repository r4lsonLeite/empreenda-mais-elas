import { Bot, MessageCircle, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'

/** Chat de suporte (passo 11 do fluxograma). O backend responde pela FAQ ou, se houver
 * chave configurada NO SERVIDOR, com IA. Nenhuma chave passa pelo navegador. */
export default function AssistenteSuporte({ embutido = false }) {
  const [aberto, setAberto] = useState(embutido)
  const [mensagens, setMensagens] = useState([
    { papel: 'assistente', texto: 'Olá! Sou a assistente do Empreenda Mais Elas. Pergunte sobre trilhas, mentorias, vendas, pagamentos ou MEI.' },
  ])
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const fim = useRef(null)

  useEffect(() => { fim.current?.scrollIntoView({ behavior: 'smooth' }) }, [mensagens, aberto])

  async function enviar(e) {
    e.preventDefault()
    const pergunta = texto.trim()
    if (!pergunta || enviando) return
    const historico = mensagens.slice(1)
    setMensagens((m) => [...m, { papel: 'usuaria', texto: pergunta }])
    setTexto('')
    setEnviando(true)
    try {
      const r = await api.post('/suporte/chat', { mensagem: pergunta, historico })
      setMensagens((m) => [...m, { papel: 'assistente', texto: r.resposta }])
    } catch (erro) {
      setMensagens((m) => [...m, { papel: 'assistente', texto: erro.message }])
    } finally {
      setEnviando(false)
    }
  }

  const painel = (
    <div className={`flex flex-col overflow-hidden bg-white ${embutido ? 'h-[480px] rounded-2xl border border-areia/70 shadow-cartao' : 'h-[min(520px,75vh)] w-[min(380px,calc(100vw-2rem))] rounded-2xl border border-areia shadow-2xl'}`}>
      <div className="flex items-center justify-between bg-tinta px-4 py-3 text-white">
        <p className="flex items-center gap-2 font-semibold"><Bot className="h-5 w-5" aria-hidden /> Assistente de suporte</p>
        {!embutido && <button type="button" onClick={() => setAberto(false)} aria-label="Fechar chat"><X className="h-5 w-5" /></button>}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto bg-creme p-4" aria-live="polite">
        {mensagens.map((m, i) => (
          <p key={i} className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm ${m.papel === 'usuaria' ? 'ml-auto rounded-br-sm bg-terracota text-white' : 'rounded-bl-sm bg-white text-tinta shadow-sm'}`}>{m.texto}</p>
        ))}
        {enviando && <p className="w-16 rounded-2xl bg-white px-3.5 py-2.5 text-sm text-tinta-fraca shadow-sm">…</p>}
        <div ref={fim} />
      </div>
      <form onSubmit={enviar} className="flex gap-2 border-t border-areia/70 p-3">
        <label htmlFor="chat-msg" className="sr-only">Sua pergunta</label>
        <input id="chat-msg" className="campo !py-2" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Digite sua dúvida…" maxLength={800} autoComplete="off" />
        <button type="submit" className="rounded-lg bg-terracota px-3 text-white hover:bg-terracota-escuro disabled:opacity-60" disabled={enviando || !texto.trim()} aria-label="Enviar">
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  )

  if (embutido) return painel
  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {aberto && painel}
      {!aberto && (
        <button type="button" onClick={() => setAberto(true)} className="flex items-center gap-2 rounded-full bg-tinta px-4 py-3 font-semibold text-white shadow-lg hover:bg-tinta-suave" aria-label="Abrir assistente de suporte">
          <MessageCircle className="h-5 w-5" /> <span className="hidden sm:inline">Precisa de ajuda?</span>
        </button>
      )}
    </div>
  )
}
