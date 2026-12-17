import { Eye, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AreaTexto, Botao, Cabecalho, Carregando, Entrada, ErroCarga, Modal, Selecao, Selo } from '../../components/ui'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

const VAZIO = { titulo: '', descricao: '', categoria: 'digital', nivel: 'iniciante', corpo: '', url: '', carga_horaria_h: '1', visibilidade: 'publico' }

export default function Conteudos() {
  const aviso = useAviso()
  const { dados, carregando, erro, recarregar } = useDados('/aprendizagem/conteudos', [])
  const [editando, setEditando] = useState(null)
  const [salvando, setSalvando] = useState(false)

  async function abrirEdicao(c) {
    try {
      const completo = await api.get(`/aprendizagem/conteudos/${c.id}`)
      setEditando({ ...VAZIO, ...completo, url: completo.url || '', corpo: completo.corpo || '', descricao: completo.descricao || '', carga_horaria_h: String(completo.carga_horaria_h) })
    } catch (e) {
      aviso.erro(e)
    }
  }

  async function salvar(e) {
    e.preventDefault()
    setSalvando(true)
    const { id, ...c } = editando
    const corpo = { titulo: c.titulo, descricao: c.descricao, categoria: c.categoria, nivel: c.nivel, corpo: c.corpo, url: c.url || null, carga_horaria_h: Number(c.carga_horaria_h), visibilidade: c.visibilidade }
    try {
      if (id) await api.put(`/aprendizagem/conteudos/${id}`, corpo)
      else await api.post('/aprendizagem/conteudos', corpo)
      aviso.sucesso('Conteúdo salvo.')
      setEditando(null)
      recarregar()
    } catch (erro2) {
      aviso.erro(erro2)
    } finally {
      setSalvando(false)
    }
  }

  const mudar = (k) => (e) => setEditando({ ...editando, [k]: e.target.value })
  return (
    <>
      <Cabecalho titulo="Conteúdos" subtitulo="Aulas usadas para montar as trilhas. Conteúdos em rascunho não entram em novas trilhas." acoes={<Botao onClick={() => setEditando({ ...VAZIO })}><Plus className="h-4 w-4" aria-hidden /> Novo conteúdo</Botao>} />
      {carregando ? <Carregando /> : erro ? <ErroCarga erro={erro} tentar={recarregar} /> : (
        <div className="overflow-x-auto rounded-2xl border border-areia bg-white">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-areia bg-creme/60 text-xs uppercase tracking-wider text-tinta-fraca">
              <tr><th className="px-4 py-3">Título</th><th className="px-4 py-3">Categoria</th><th className="px-4 py-3">Nível</th><th className="px-4 py-3">Carga</th><th className="px-4 py-3">Visibilidade</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-areia/70">
              {dados.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-semibold">{c.titulo}</td>
                  <td className="px-4 py-3">{ROTULOS.categoriaConteudo[c.categoria]}</td>
                  <td className="px-4 py-3">{ROTULOS.nivel[c.nivel]}</td>
                  <td className="px-4 py-3">{c.carga_horaria_h} h</td>
                  <td className="px-4 py-3"><Selo tom={c.visibilidade === 'publico' ? 'sucesso' : 'neutro'}>{c.visibilidade === 'publico' ? 'Publicado' : 'Rascunho'}</Selo></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link to={`/app/conteudos/${c.id}`} className="rounded p-2 text-tinta-suave hover:bg-creme" aria-label={`Ver ${c.titulo}`}><Eye className="h-4 w-4" /></Link>
                      <button type="button" className="rounded p-2 text-tinta-suave hover:bg-creme" aria-label={`Editar ${c.titulo}`} onClick={() => abrirEdicao(c)}><Pencil className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal aberto={Boolean(editando)} aoFechar={() => setEditando(null)} titulo={editando?.id ? 'Editar conteúdo' : 'Novo conteúdo'} largura="max-w-2xl">
        {editando && (
          <form onSubmit={salvar} className="grid gap-3 sm:grid-cols-2">
            <Entrada className="sm:col-span-2" rotulo="Título" value={editando.titulo} onChange={mudar('titulo')} required minLength={3} />
            <Entrada className="sm:col-span-2" rotulo="Resumo" value={editando.descricao} onChange={mudar('descricao')} maxLength={500} />
            <Selecao rotulo="Categoria" opcoes={ROTULOS.categoriaConteudo} value={editando.categoria} onChange={mudar('categoria')} />
            <Selecao rotulo="Nível" opcoes={ROTULOS.nivel} value={editando.nivel} onChange={mudar('nivel')} />
            <Entrada rotulo="Carga horária (h)" type="number" step="0.25" min="0.25" value={editando.carga_horaria_h} onChange={mudar('carga_horaria_h')} />
            <Selecao rotulo="Visibilidade" opcoes={{ publico: 'Publicado', rascunho: 'Rascunho' }} value={editando.visibilidade} onChange={mudar('visibilidade')} />
            <AreaTexto className="sm:col-span-2" rotulo="Texto da aula" rows={8} value={editando.corpo} onChange={mudar('corpo')} />
            <Entrada className="sm:col-span-2" rotulo="Link de material complementar (https, opcional)" type="url" value={editando.url} onChange={mudar('url')} />
            <Botao type="submit" className="sm:col-span-2" carregando={salvando}>Salvar</Botao>
          </form>
        )}
      </Modal>
    </>
  )
}
