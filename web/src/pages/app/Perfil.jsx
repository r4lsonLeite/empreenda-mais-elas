import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AreaTexto, Botao, Cabecalho, Cartao, Entrada, Selecao } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useAviso } from '../../context/AvisoContext'
import { api } from '../../lib/api'
import { ROTULOS } from '../../lib/formato'

export default function Perfil() {
  const { usuario, setUsuario } = useAuth()
  const aviso = useAviso()
  const navegar = useNavigate()
  const p = usuario.perfil || {}
  const e = usuario.endereco || {}
  const [campos, setCampos] = useState({
    nome: usuario.nome, telefone: usuario.telefone || '',
    setor: p.setor || '', estagio: p.estagio || '', possui_negocio: Boolean(p.possui_negocio), nome_negocio: p.nome_negocio || '',
    descricao: p.descricao || '', especialidades: p.especialidades || '',
    logradouro: e.logradouro || '', cidade: e.cidade || '', estado: e.estado || 'CE', cep: e.cep || '',
  })
  const [senhas, setSenhas] = useState({ senha_atual: '', nova_senha: '' })
  const [salvando, setSalvando] = useState(false)
  const mudar = (c) => (ev) => setCampos({ ...campos, [c]: ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value })
  const ehEmpreendedora = usuario.tipo === 'empreendedora'

  async function salvar(ev) {
    ev.preventDefault()
    setSalvando(true)
    const corpo = { nome: campos.nome, telefone: campos.telefone }
    if (ehEmpreendedora) Object.assign(corpo, { setor: campos.setor, estagio: campos.estagio, possui_negocio: campos.possui_negocio, nome_negocio: campos.nome_negocio, descricao: campos.descricao })
    if (usuario.tipo === 'mentora') Object.assign(corpo, { especialidades: campos.especialidades, descricao: campos.descricao })
    if (campos.logradouro || campos.cep) corpo.endereco = { logradouro: campos.logradouro, cidade: campos.cidade, estado: campos.estado, cep: campos.cep }
    try {
      const r = await api.put('/perfil', corpo)
      const estavaIncompleto = ehEmpreendedora && !usuario.perfil?.completo
      setUsuario(r.usuario)
      aviso.sucesso('Perfil atualizado!')
      if (estavaIncompleto && r.usuario.perfil?.completo) navegar('/app/diagnostico')
    } catch (erro) {
      aviso.erro(erro)
    } finally {
      setSalvando(false)
    }
  }

  async function trocarSenha(ev) {
    ev.preventDefault()
    try {
      await api.put('/perfil/senha', senhas)
      setSenhas({ senha_atual: '', nova_senha: '' })
      aviso.sucesso('Senha alterada.')
    } catch (erro) {
      aviso.erro(erro)
    }
  }

  return (
    <>
      <Cabecalho titulo="Meu perfil" subtitulo={ehEmpreendedora ? 'Conte um pouco sobre você e seu negócio. Isso define a trilha recomendada.' : 'Seus dados de contato.'} />
      <form onSubmit={salvar} className="space-y-6">
        <Cartao className="grid gap-4 sm:grid-cols-2">
          <h2 className="text-lg font-bold sm:col-span-2">Dados pessoais</h2>
          <Entrada rotulo="Nome" value={campos.nome} onChange={mudar('nome')} required />
          <Entrada rotulo="WhatsApp" type="tel" value={campos.telefone} onChange={mudar('telefone')} />
          <Entrada rotulo="E-mail" value={usuario.email} disabled dica="O e-mail é usado para entrar e não pode ser alterado." />
        </Cartao>

        {ehEmpreendedora && (
          <Cartao className="grid gap-4 sm:grid-cols-2">
            <h2 className="text-lg font-bold sm:col-span-2">Meu negócio</h2>
            <Selecao rotulo="Setor" vazio="Selecione…" opcoes={ROTULOS.setor} value={campos.setor} onChange={mudar('setor')} required />
            <Selecao rotulo="Estágio" vazio="Selecione…" opcoes={ROTULOS.estagio} value={campos.estagio} onChange={mudar('estagio')} required />
            <fieldset className="sm:col-span-2">
              <legend className="rotulo">Você já tem um negócio ativo (já vende)?</legend>
              <div className="flex gap-3">
                {[[true, 'Sim, já vendo'], [false, 'Ainda não']].map(([v, r]) => (
                  <label key={r} className={`flex-1 cursor-pointer rounded-lg border-2 px-4 py-3 text-center font-semibold ${campos.possui_negocio === v ? 'border-terracota bg-terracota-claro/50' : 'border-areia bg-white'}`}>
                    <input type="radio" name="possui" className="sr-only" checked={campos.possui_negocio === v} onChange={() => setCampos({ ...campos, possui_negocio: v })} /> {r}
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs text-tinta-fraca">Com negócio ativo você recebe a trilha acelerada; sem negócio, a trilha inicial.</p>
            </fieldset>
            <Entrada rotulo="Nome do negócio (opcional)" value={campos.nome_negocio} onChange={mudar('nome_negocio')} />
            <AreaTexto className="sm:col-span-2" rotulo="Descrição (opcional)" value={campos.descricao} onChange={mudar('descricao')} maxLength={1000} />
          </Cartao>
        )}

        {usuario.tipo === 'mentora' && (
          <Cartao className="grid gap-4">
            <h2 className="text-lg font-bold">Como mentora</h2>
            <Entrada rotulo="Especialidades" value={campos.especialidades} onChange={mudar('especialidades')} />
            <AreaTexto rotulo="Apresentação" value={campos.descricao} onChange={mudar('descricao')} />
          </Cartao>
        )}

        <Cartao className="grid gap-4 sm:grid-cols-4">
          <h2 className="text-lg font-bold sm:col-span-4">Localização</h2>
          <Entrada className="sm:col-span-2" rotulo="Rua e número" value={campos.logradouro} onChange={mudar('logradouro')} />
          <Entrada rotulo="CEP" inputMode="numeric" placeholder="00000-000" value={campos.cep} onChange={mudar('cep')} />
          <Entrada rotulo="UF" maxLength={2} value={campos.estado} onChange={(ev) => setCampos({ ...campos, estado: ev.target.value.toUpperCase() })} />
          <Entrada className="sm:col-span-2" rotulo="Cidade" value={campos.cidade} onChange={mudar('cidade')} />
        </Cartao>
        <Botao type="submit" tamanho="lg" carregando={salvando}>Salvar perfil</Botao>
      </form>

      <form onSubmit={trocarSenha} className="mt-8">
        <Cartao className="grid gap-4 sm:grid-cols-3 sm:items-end">
          <h2 className="text-lg font-bold sm:col-span-3">Alterar senha</h2>
          <Entrada rotulo="Senha atual" type="password" autoComplete="current-password" value={senhas.senha_atual} onChange={(ev) => setSenhas({ ...senhas, senha_atual: ev.target.value })} />
          <Entrada rotulo="Nova senha" type="password" autoComplete="new-password" value={senhas.nova_senha} onChange={(ev) => setSenhas({ ...senhas, nova_senha: ev.target.value })} />
          <Botao type="submit" variante="secundario">Alterar senha</Botao>
        </Cartao>
      </form>
    </>
  )
}
