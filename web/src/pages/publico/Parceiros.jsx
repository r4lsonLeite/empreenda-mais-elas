import { CheckCircle2, ExternalLink, Handshake, Lock } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Botao, Cabecalho, Cartao, Carregando, ErroCarga, Selo } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { useDados } from '../../lib/useDados'

const CATEGORIA = { capacitacao: 'Capacitação', microcredito: 'Microcrédito', rede: 'Rede de apoio' }

export default function Parceiros() {
  const { usuario } = useAuth()
  const aviso = useAviso()
  const { dados, carregando, erro, recarregar } = useDados('/parceiros')
  const [enviando, setEnviando] = useState(null)

  async function interesse(oferta) {
    setEnviando(oferta.id)
    try {
      const r = await api.post(`/parceiros/ofertas/${oferta.id}/interesse`)
      aviso.sucesso(r.mensagem)
      if (r.url_inscricao) window.open(r.url_inscricao, '_blank', 'noopener,noreferrer')
    } catch (e) {
      aviso.erro(e)
    } finally {
      setEnviando(null)
    }
  }

  return (
    <div className={usuario ? '' : 'mx-auto max-w-6xl px-4 py-10 sm:px-8'}>
      <Cabecalho titulo="Parceiros e crédito" subtitulo="Conexão com SEBRAE, instituições financeiras e redes de apoio. As ofertas são indicadas de acordo com o seu diagnóstico." />
      {usuario?.tipo === 'empreendedora' && dados && !dados.tem_diagnostico && (
        <p className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          Responda ao <Link to="/app/diagnostico" className="font-semibold underline">diagnóstico</Link> para desbloquear as ofertas de microcrédito e programas específicos para o seu nível.
        </p>
      )}
      {erro && <ErroCarga erro={erro} tentar={recarregar} />}
      {carregando ? <Carregando /> : (
        <div className="space-y-6">
          {dados?.parceiros.map((p) => (
            <Cartao key={p.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-xl font-extrabold"><Handshake className="h-5 w-5 text-salvia" aria-hidden /> {p.nome}</h2>
                  <p className="mt-1 max-w-3xl text-tinta-suave">{p.descricao}</p>
                </div>
                {p.site && <a href={p.site} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-terracota hover:underline">Site <ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>}
              </div>
              <ul className="mt-5 grid gap-3 md:grid-cols-2">
                {p.ofertas.map((o) => (
                  <li key={o.id} className="flex flex-col rounded-xl border border-areia/80 bg-creme/60 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Selo tom={o.categoria === 'microcredito' ? 'destaque' : 'neutro'}>{CATEGORIA[o.categoria]}</Selo>
                      {o.elegivel === true && <Selo tom="sucesso"><CheckCircle2 className="h-3 w-3" aria-hidden /> Indicado para você</Selo>}
                      {o.elegivel === false && <Selo><Lock className="h-3 w-3" aria-hidden /> Requisitos não atendidos</Selo>}
                    </div>
                    <p className="mt-2 font-semibold">{o.titulo}</p>
                    <p className="mt-1 flex-1 text-sm text-tinta-suave">{o.descricao}</p>
                    {usuario && usuario.tipo !== 'admin' ? (
                      <Botao tamanho="sm" variante={o.elegivel ? 'primario' : 'secundario'} className="mt-3 self-start" carregando={enviando === o.id} onClick={() => interesse(o)}>
                        Tenho interesse
                      </Botao>
                    ) : !usuario && <Link to="/cadastro" className="mt-3 text-sm font-semibold text-terracota hover:underline">Cadastre-se para ver se você é elegível</Link>}
                  </li>
                ))}
              </ul>
            </Cartao>
          ))}
          <p className="text-xs text-tinta-fraca">Parcerias apresentadas para fins acadêmicos; os links levam aos sites públicos das instituições.</p>
        </div>
      )}
    </div>
  )
}
