import { Star } from 'lucide-react'
import { Cabecalho, Cartao, Carregando, ErroCarga, Selo, tomStatus } from '../../components/ui'
import { formatarData, formatarHorario, ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

export default function Mentorias() {
  const sessoes = useDados('/admin/mentorias', [])
  const aval = useDados('/mentorias/avaliacoes', [])
  return (
    <>
      <Cabecalho titulo="Mentorias" subtitulo="Acompanhe as sessões e a avaliação das mentoras." />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <section aria-labelledby="sessoes">
          <h2 id="sessoes" className="mb-3 text-lg font-bold">Sessões</h2>
          {sessoes.carregando ? <Carregando /> : sessoes.erro ? <ErroCarga erro={sessoes.erro} tentar={sessoes.recarregar} /> : (
            <div className="overflow-x-auto rounded-2xl border border-areia bg-white">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-areia bg-creme/60 text-xs uppercase tracking-wider text-tinta-fraca">
                  <tr><th className="px-4 py-3">Tema</th><th className="px-4 py-3">Mentora</th><th className="px-4 py-3">Empreendedora</th><th className="px-4 py-3">Quando</th><th className="px-4 py-3">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-areia/70">
                  {sessoes.dados.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-semibold">{s.tema}</td>
                      <td className="px-4 py-3">{s.mentora.nome}</td>
                      <td className="px-4 py-3">{s.empreendedora.nome}</td>
                      <td className="px-4 py-3 text-tinta-suave">{formatarHorario(s.inicio, s.fim)}</td>
                      <td className="px-4 py-3"><Selo tom={tomStatus(s.status)}>{ROTULOS.mentoria[s.status]}</Selo></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {sessoes.dados.length === 0 && <p className="p-6 text-center text-tinta-suave">Nenhuma mentoria registrada.</p>}
            </div>
          )}
        </section>
        <section aria-labelledby="avaliacoes">
          <h2 id="avaliacoes" className="mb-3 text-lg font-bold">Avaliações recentes</h2>
          {aval.carregando ? <Carregando /> : aval.dados.length === 0 ? <p className="text-tinta-suave">Nenhuma avaliação ainda.</p> : (
            <div className="space-y-3">
              {aval.dados.map((a) => (
                <Cartao key={a.id} className="!p-4">
                  <div className="flex items-center gap-1" aria-label={`Nota ${a.nota} de 5`}>
                    {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`h-4 w-4 ${n <= a.nota ? 'fill-terracota text-terracota' : 'text-areia'}`} aria-hidden />)}
                  </div>
                  <p className="mt-1 text-sm font-semibold">{a.mentora} · “{a.tema}”</p>
                  {a.comentario && <p className="text-sm text-tinta-suave">{a.comentario}</p>}
                  <p className="mt-1 text-xs text-tinta-fraca">por {a.empreendedora} em {formatarData(a.data_avaliacao)}</p>
                </Cartao>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
