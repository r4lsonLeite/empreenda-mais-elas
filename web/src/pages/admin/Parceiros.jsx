import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { AreaTexto, Botao, Cabecalho, Cartao, Carregando, Entrada, ErroCarga, Modal, Selecao, Selo } from '../../components/ui'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

const TIPOS = { capacitacao: 'Capacitação', financeiro: 'Instituição financeira', rede: 'Rede de apoio' }
const CATEGORIAS = { capacitacao: 'Capacitação', microcredito: 'Microcrédito', rede: 'Rede' }

function descreverCriterios(c) {
  const partes = []
  if (c.niveis?.length) partes.push(`nível ${c.niveis.map((n) => ROTULOS.nivel[n]).join('/')}`)
  if (c.score_min != null) partes.push(`score ≥ ${c.score_min}`)
  if (c.score_max != null) partes.push(`score ≤ ${c.score_max}`)
  if (c.possui_negocio != null) partes.push(c.possui_negocio ? 'com negócio ativo' : 'sem negócio ativo')
  return partes.length ? partes.join(' · ') : 'Aberta a todas'
}

export default function Parceiros() {
  const aviso = useAviso()
  const { dados, carregando, erro, recarregar } = useDados('/parceiros', { parceiros: [] })
  const [parceiro, setParceiro] = useState(null)
  const [oferta, setOferta] = useState(null)
  const [salvando, setSalvando] = useState(false)

  async function executar(fn, msg) {
    setSalvando(true)
    try {
      await fn()
      aviso.sucesso(msg)
      setParceiro(null)
      setOferta(null)
      recarregar()
    } catch (e) {
      aviso.erro(e)
    } finally {
      setSalvando(false)
    }
  }

  function salvarParceiro(e) {
    e.preventDefault()
    const { id, nome, tipo, contato, site, descricao } = parceiro
    const corpo = { nome, tipo, contato, site: site || null, descricao }
    executar(() => (id ? api.put(`/parceiros/${id}`, corpo) : api.post('/parceiros', corpo)), 'Parceiro salvo.')
  }

  function salvarOferta(e) {
    e.preventDefault()
    const o = oferta
    const criterios = {}
    if (o.niveis.length) criterios.niveis = o.niveis
    if (o.score_min !== '') criterios.score_min = Number(o.score_min)
    if (o.score_max !== '') criterios.score_max = Number(o.score_max)
    if (o.possui_negocio !== '') criterios.possui_negocio = o.possui_negocio === 'sim'
    const corpo = { id_parceiro: o.id_parceiro, titulo: o.titulo, descricao: o.descricao, categoria: o.categoria, url_inscricao: o.url_inscricao || null, ativa: o.ativa, criterios }
    executar(() => (o.id ? api.put(`/parceiros/ofertas/${o.id}`, corpo) : api.post('/parceiros/ofertas', corpo)), 'Oferta salva.')
  }

  function editarOferta(p, of) {
    const c = of?.criterios || {}
    setOferta({
      id: of?.id, id_parceiro: p.id, titulo: of?.titulo || '', descricao: of?.descricao || '', categoria: of?.categoria || 'capacitacao',
      url_inscricao: of?.url_inscricao || '', ativa: of ? of.ativa : true, niveis: c.niveis || [],
      score_min: c.score_min ?? '', score_max: c.score_max ?? '', possui_negocio: c.possui_negocio == null ? '' : c.possui_negocio ? 'sim' : 'nao',
    })
  }

  return (
    <>
      <Cabecalho titulo="Parceiros e ofertas" subtitulo="Conexões com SEBRAE, instituições financeiras e redes (passo 8B/9A do fluxograma). Critérios definem quem vê a oferta como indicada." acoes={<Botao onClick={() => setParceiro({ nome: '', tipo: 'capacitacao', contato: '', site: '', descricao: '' })}><Plus className="h-4 w-4" aria-hidden /> Novo parceiro</Botao>} />
      {carregando ? <Carregando /> : erro ? <ErroCarga erro={erro} tentar={recarregar} /> : (
        <div className="space-y-4">
          {dados.parceiros.map((p) => (
            <Cartao key={p.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><h2 className="font-sans text-lg font-bold">{p.nome}</h2><p className="text-sm text-tinta-suave">{TIPOS[p.tipo]}{p.contato && ` · ${p.contato}`}</p></div>
                <div className="flex gap-1">
                  <Botao tamanho="sm" variante="secundario" onClick={() => editarOferta(p, null)}><Plus className="h-4 w-4" aria-hidden /> Oferta</Botao>
                  <button type="button" className="rounded p-2 text-tinta-suave hover:bg-creme" aria-label={`Editar ${p.nome}`} onClick={() => setParceiro({ ...p, contato: p.contato || '', site: p.site || '', descricao: p.descricao || '' })}><Pencil className="h-4 w-4" /></button>
                  <button type="button" className="rounded p-2 text-tinta-suave hover:bg-red-50 hover:text-red-700" aria-label={`Remover ${p.nome}`} onClick={() => window.confirm(`Remover ${p.nome} e suas ofertas?`) && executar(() => api.del(`/parceiros/${p.id}`), 'Parceiro removido.')}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <ul className="mt-3 divide-y divide-areia/70">
                {p.ofertas.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <span><span className="font-semibold">{o.titulo}</span> <Selo>{CATEGORIAS[o.categoria]}</Selo> {!o.ativa && <Selo tom="alerta">Inativa</Selo>}<br /><span className="text-xs text-tinta-fraca">{descreverCriterios(o.criterios)}</span></span>
                    <span className="flex gap-1">
                      <button type="button" className="rounded p-1.5 text-tinta-suave hover:bg-creme" aria-label={`Editar ${o.titulo}`} onClick={() => editarOferta(p, o)}><Pencil className="h-4 w-4" /></button>
                      <button type="button" className="rounded p-1.5 text-tinta-suave hover:bg-red-50 hover:text-red-700" aria-label={`Remover ${o.titulo}`} onClick={() => window.confirm('Remover esta oferta?') && executar(() => api.del(`/parceiros/ofertas/${o.id}`), 'Oferta removida.')}><Trash2 className="h-4 w-4" /></button>
                    </span>
                  </li>
                ))}
                {p.ofertas.length === 0 && <li className="py-2 text-sm text-tinta-fraca">Sem ofertas cadastradas.</li>}
              </ul>
            </Cartao>
          ))}
        </div>
      )}

      <Modal aberto={Boolean(parceiro)} aoFechar={() => setParceiro(null)} titulo={parceiro?.id ? 'Editar parceiro' : 'Novo parceiro'}>
        {parceiro && (
          <form onSubmit={salvarParceiro} className="space-y-3">
            <Entrada rotulo="Nome" value={parceiro.nome} onChange={(e) => setParceiro({ ...parceiro, nome: e.target.value })} required />
            <Selecao rotulo="Tipo" opcoes={TIPOS} value={parceiro.tipo} onChange={(e) => setParceiro({ ...parceiro, tipo: e.target.value })} />
            <Entrada rotulo="Contato" value={parceiro.contato} onChange={(e) => setParceiro({ ...parceiro, contato: e.target.value })} />
            <Entrada rotulo="Site (https)" type="url" value={parceiro.site} onChange={(e) => setParceiro({ ...parceiro, site: e.target.value })} />
            <AreaTexto rotulo="Descrição" value={parceiro.descricao} onChange={(e) => setParceiro({ ...parceiro, descricao: e.target.value })} />
            <Botao type="submit" className="w-full" carregando={salvando}>Salvar</Botao>
          </form>
        )}
      </Modal>

      <Modal aberto={Boolean(oferta)} aoFechar={() => setOferta(null)} titulo={oferta?.id ? 'Editar oferta' : 'Nova oferta'} largura="max-w-xl">
        {oferta && (
          <form onSubmit={salvarOferta} className="grid gap-3 sm:grid-cols-2">
            <Entrada className="sm:col-span-2" rotulo="Título" value={oferta.titulo} onChange={(e) => setOferta({ ...oferta, titulo: e.target.value })} required />
            <AreaTexto className="sm:col-span-2" rotulo="Descrição" value={oferta.descricao} onChange={(e) => setOferta({ ...oferta, descricao: e.target.value })} />
            <Selecao rotulo="Categoria" opcoes={CATEGORIAS} value={oferta.categoria} onChange={(e) => setOferta({ ...oferta, categoria: e.target.value })} />
            <Entrada rotulo="Link de inscrição (https)" type="url" value={oferta.url_inscricao} onChange={(e) => setOferta({ ...oferta, url_inscricao: e.target.value })} />
            <fieldset className="sm:col-span-2">
              <legend className="rotulo">Critérios de elegibilidade (opcional)</legend>
              <div className="flex flex-wrap gap-3">
                {Object.entries(ROTULOS.nivel).map(([k, r]) => (
                  <label key={k} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="accent-terracota" checked={oferta.niveis.includes(k)} onChange={(e) => setOferta({ ...oferta, niveis: e.target.checked ? [...oferta.niveis, k] : oferta.niveis.filter((n) => n !== k) })} /> {r}
                  </label>
                ))}
              </div>
            </fieldset>
            <Entrada rotulo="Score mínimo" type="number" min="0" max="100" value={oferta.score_min} onChange={(e) => setOferta({ ...oferta, score_min: e.target.value })} />
            <Entrada rotulo="Score máximo" type="number" min="0" max="100" value={oferta.score_max} onChange={(e) => setOferta({ ...oferta, score_max: e.target.value })} />
            <Selecao rotulo="Negócio ativo" opcoes={{ '': 'Indiferente', sim: 'Somente com negócio', nao: 'Somente sem negócio' }} value={oferta.possui_negocio} onChange={(e) => setOferta({ ...oferta, possui_negocio: e.target.value })} />
            <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" className="accent-terracota" checked={oferta.ativa} onChange={(e) => setOferta({ ...oferta, ativa: e.target.checked })} /> Oferta ativa</label>
            <Botao type="submit" className="sm:col-span-2" carregando={salvando}>Salvar</Botao>
          </form>
        )}
      </Modal>
    </>
  )
}
