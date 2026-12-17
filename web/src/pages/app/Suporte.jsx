import AssistenteSuporte from '../../components/AssistenteSuporte'
import { Cabecalho, Carregando } from '../../components/ui'
import { useDados } from '../../lib/useDados'

export default function Suporte() {
  const { dados, carregando } = useDados('/suporte/faq', [])
  return (
    <>
      <Cabecalho titulo="Ajuda e suporte" subtitulo="Perguntas frequentes e assistente virtual." />
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <section aria-labelledby="faq">
          <h2 id="faq" className="mb-3 text-xl font-bold">Perguntas frequentes</h2>
          {carregando ? <Carregando /> : (
            <div className="space-y-2">
              {dados.map((f) => (
                <details key={f.pergunta} className="group rounded-xl border border-areia bg-white px-5 py-4">
                  <summary className="cursor-pointer list-none font-semibold marker:hidden">
                    <span className="flex items-center justify-between gap-3">{f.pergunta}<span className="text-terracota transition group-open:rotate-45" aria-hidden>+</span></span>
                  </summary>
                  <p className="mt-2 text-tinta-suave">{f.resposta}</p>
                </details>
              ))}
            </div>
          )}
        </section>
        <section aria-labelledby="assistente">
          <h2 id="assistente" className="mb-3 text-xl font-bold">Assistente</h2>
          <AssistenteSuporte embutido />
        </section>
      </div>
    </>
  )
}
