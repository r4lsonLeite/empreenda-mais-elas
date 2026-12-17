const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatarMoeda = (v) => moeda.format(Number(v || 0))

export function formatarData(iso, comHora = false) {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleString('pt-BR', comHora
    ? { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatarHorario(inicioIso, fimIso) {
  const ini = new Date(inicioIso)
  const fim = new Date(fimIso)
  const dia = ini.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })
  const h = (d) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return `${dia}, ${h(ini)}–${h(fim)}`
}

export const iniciais = (nome = '') =>
  nome.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || 'EM'

export const ROTULOS = {
  tipo: { empreendedora: 'Empreendedora', cliente: 'Cliente', mentora: 'Mentora', admin: 'Administradora' },
  nivel: { iniciante: 'Iniciante', intermediario: 'Intermediário', avancado: 'Avançado' },
  setor: {
    alimentacao: 'Alimentação', moda: 'Moda', beleza: 'Beleza', artesanato: 'Artesanato', servicos: 'Serviços',
    comercio: 'Comércio', agricultura: 'Agricultura', tecnologia: 'Tecnologia', outro: 'Outro',
  },
  estagio: { ideia: 'Tenho uma ideia', inicio: 'Começando a vender', crescimento: 'Em crescimento', consolidado: 'Consolidado' },
  categoriaProduto: {
    alimentacao: 'Alimentação', moda: 'Moda', beleza: 'Beleza', artesanato: 'Artesanato', casa: 'Casa', servicos: 'Serviços', outros: 'Outros',
  },
  categoriaConteudo: {
    digital: 'Tecnologia', modelo_negocio: 'Modelo de negócio', gestao: 'Gestão', financas: 'Finanças',
    marketing: 'Divulgação', vendas: 'Vendas', formalizacao: 'Formalização',
  },
  pedido: {
    aguardando_pagamento: 'Aguardando pagamento', pago: 'Pago', enviado: 'Enviado', entregue: 'Entregue', cancelado: 'Cancelado',
  },
  mentoria: { agendada: 'Agendada', em_andamento: 'Em andamento', concluida: 'Concluída', cancelada: 'Cancelada' },
  pagamento: { pendente: 'Pendente', aprovado: 'Aprovado', recusado: 'Recusado', expirado: 'Expirado' },
}
