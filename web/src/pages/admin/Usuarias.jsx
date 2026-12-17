import { Search, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { AreaTexto, Botao, Cabecalho, Carregando, Entrada, ErroCarga, Modal, Selo } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { formatarData, ROTULOS } from '../../lib/formato'
import { useDados } from '../../lib/useDados'

export default function Usuarias() {
  const { usuario: eu } = useAuth()
  const aviso = useAviso()
  const [filtro, setFiltro] = useState({ tipo: '', q: '' })
  const [busca, setBusca] = useState('')
  const consulta = new URLSearchParams(Object.entries(filtro).filter(([, v]) => v)).toString()
  const { dados, carregando, erro, recarregar } = useDados(`/admin/usuarias${consulta ? `?${consulta}` : ''}`, [])
  const [nova, setNova] = useState(null)
  const [senhaGerada, setSenhaGerada] = useState(null)
  const [salvando, setSalvando] = useState(false)

  async function alternar(u) {
    const status = u.status === 'ativo' ? 'inativo' : 'ativo'
    if (status === 'inativo' && !window.confirm(`Desativar o acesso de ${u.nome}?`)) return
    try {
      await api.put(`/admin/usuarias/${u.id}/status`, { status })
      aviso.sucesso(status === 'ativo' ? 'Acesso reativado.' : 'Acesso desativado.')
      recarregar()
    } catch (e) {
      aviso.erro(e)
    }
  }

  async function criarMentora(e) {
    e.preventDefault()
    setSalvando(true)
    try {
      const r = await api.post('/admin/mentoras', nova)
      setNova(null)
      setSenhaGerada({ email: r.usuario.email, senha: r.senha_temporaria })
      recarregar()
    } catch (erro2) {
      aviso.erro(erro2)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <Cabecalho titulo="Usuárias" subtitulo="Gerencie contas e cadastre mentoras." acoes={<Botao onClick={() => setNova({ nome: '', email: '', telefone: '', especialidades: '', descricao: '' })}><UserPlus className="h-4 w-4" aria-hidden /> Cadastrar mentora</Botao>} />
      <form className="mb-4 flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); setFiltro({ ...filtro, q: busca }) }}>
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tinta-fraca" aria-hidden />
          <input className="campo pl-9" placeholder="Buscar por nome ou e-mail" aria-label="Buscar" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <select className="campo w-auto" aria-label="Perfil" value={filtro.tipo} onChange={(e) => setFiltro({ ...filtro, tipo: e.target.value })}>
          <option value="">Todos os perfis</option>
          {Object.entries(ROTULOS.tipo).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <Botao type="submit" variante="secundario">Buscar</Botao>
      </form>
      {carregando ? <Carregando /> : erro ? <ErroCarga erro={erro} tentar={recarregar} /> : (
        <div className="overflow-x-auto rounded-2xl border border-areia bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-areia bg-creme/60 text-xs uppercase tracking-wider text-tinta-fraca">
              <tr><th className="px-4 py-3">Nome</th><th className="px-4 py-3">Perfil</th><th className="px-4 py-3">Negócio</th><th className="px-4 py-3">Cadastro</th><th className="px-4 py-3">Status</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-areia/70">
              {dados.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3"><p className="font-semibold">{u.nome}</p><p className="text-xs text-tinta-fraca">{u.email}</p></td>
                  <td className="px-4 py-3">{ROTULOS.tipo[u.tipo]}</td>
                  <td className="px-4 py-3 text-tinta-suave">{u.perfil?.setor ? `${ROTULOS.setor[u.perfil.setor]} · ${ROTULOS.estagio[u.perfil.estagio] || ''}` : u.perfil?.especialidades || '—'}</td>
                  <td className="px-4 py-3 text-tinta-suave">{formatarData(u.data_cadastro)}</td>
                  <td className="px-4 py-3"><Selo tom={u.status === 'ativo' ? 'sucesso' : 'alerta'}>{u.status === 'ativo' ? 'Ativa' : 'Inativa'}</Selo></td>
                  <td className="px-4 py-3 text-right">{u.id !== eu.id && <Botao tamanho="sm" variante="fantasma" onClick={() => alternar(u)}>{u.status === 'ativo' ? 'Desativar' : 'Reativar'}</Botao>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {dados.length === 0 && <p className="p-6 text-center text-tinta-suave">Nenhuma usuária encontrada.</p>}
        </div>
      )}

      <Modal aberto={Boolean(nova)} aoFechar={() => setNova(null)} titulo="Cadastrar mentora">
        {nova && (
          <form onSubmit={criarMentora} className="space-y-3">
            <Entrada rotulo="Nome" value={nova.nome} onChange={(e) => setNova({ ...nova, nome: e.target.value })} required />
            <Entrada rotulo="E-mail" type="email" value={nova.email} onChange={(e) => setNova({ ...nova, email: e.target.value })} required />
            <Entrada rotulo="WhatsApp (opcional)" value={nova.telefone} onChange={(e) => setNova({ ...nova, telefone: e.target.value })} />
            <Entrada rotulo="Especialidades" placeholder="Ex.: finanças, precificação" value={nova.especialidades} onChange={(e) => setNova({ ...nova, especialidades: e.target.value })} required />
            <AreaTexto rotulo="Apresentação" value={nova.descricao} onChange={(e) => setNova({ ...nova, descricao: e.target.value })} />
            <Botao type="submit" className="w-full" carregando={salvando}>Cadastrar</Botao>
          </form>
        )}
      </Modal>
      <Modal aberto={Boolean(senhaGerada)} aoFechar={() => setSenhaGerada(null)} titulo="Mentora cadastrada">
        <p className="text-tinta-suave">Repasse a senha temporária abaixo por um canal seguro. Ela <strong>não será exibida novamente</strong>; peça que a mentora a altere no primeiro acesso.</p>
        <dl className="mt-4 space-y-2 rounded-lg bg-creme p-4 text-sm">
          <div><dt className="font-semibold">E-mail</dt><dd>{senhaGerada?.email}</dd></div>
          <div><dt className="font-semibold">Senha temporária</dt><dd className="select-all font-mono text-base">{senhaGerada?.senha}</dd></div>
        </dl>
        <Botao className="mt-4 w-full" onClick={() => setSenhaGerada(null)}>Entendi</Botao>
      </Modal>
    </>
  )
}
