import { Loader2, X } from 'lucide-react'
import { useEffect, useId } from 'react'

const VARIANTES = {
  primario: 'bg-terracota text-white hover:bg-terracota-escuro shadow-sm',
  secundario: 'border border-areia bg-white text-tinta hover:border-tinta-fraca',
  fantasma: 'text-tinta-suave hover:bg-creme-escuro hover:text-tinta',
  salvia: 'bg-salvia text-white hover:bg-salvia-escuro',
  perigo: 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
}

export function Botao({ variante = 'primario', carregando, className = '', children, tamanho = 'md', ...props }) {
  const tam = tamanho === 'sm' ? 'px-3 py-1.5 text-sm' : tamanho === 'lg' ? 'px-6 py-3.5 text-base' : 'px-4 py-2.5 text-[15px]'
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-60 ${tam} ${VARIANTES[variante]} ${className}`}
      disabled={carregando || props.disabled}
      {...props}
    >
      {carregando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export function Campo({ rotulo, dica, erro, children, className = '' }) {
  const id = useId()
  const filho = typeof children === 'function' ? children(id) : children
  return (
    <div className={className}>
      {rotulo && <label htmlFor={id} className="rotulo">{rotulo}</label>}
      {filho}
      {dica && !erro && <p className="mt-1 text-xs text-tinta-fraca">{dica}</p>}
      {erro && <p className="mt-1 text-xs font-medium text-red-700">{erro}</p>}
    </div>
  )
}

export function Entrada({ rotulo, dica, className = '', ...props }) {
  return <Campo rotulo={rotulo} dica={dica} className={className}>{(id) => <input id={id} className="campo" {...props} />}</Campo>
}

export function AreaTexto({ rotulo, dica, className = '', ...props }) {
  return <Campo rotulo={rotulo} dica={dica} className={className}>{(id) => <textarea id={id} className="campo min-h-[96px]" {...props} />}</Campo>
}

export function Selecao({ rotulo, dica, opcoes, className = '', vazio, ...props }) {
  return (
    <Campo rotulo={rotulo} dica={dica} className={className}>
      {(id) => (
        <select id={id} className="campo" {...props}>
          {vazio && <option value="">{vazio}</option>}
          {Object.entries(opcoes).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
        </select>
      )}
    </Campo>
  )
}

export function Cartao({ className = '', children, ...props }) {
  return <div className={`cartao p-5 sm:p-6 ${className}`} {...props}>{children}</div>
}

export function Cabecalho({ titulo, subtitulo, acoes }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{titulo}</h1>
        {subtitulo && <p className="mt-1 max-w-2xl text-tinta-suave">{subtitulo}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </div>
  )
}

const SELOS = {
  neutro: 'bg-creme-escuro text-tinta-suave',
  sucesso: 'bg-salvia-claro text-salvia-escuro',
  alerta: 'bg-amber-100 text-amber-900',
  perigo: 'bg-red-100 text-red-800',
  destaque: 'bg-terracota-claro text-terracota-escuro',
}

export function Selo({ tom = 'neutro', children, className = '' }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${SELOS[tom]} ${className}`}>{children}</span>
}

export const tomStatus = (status) => ({
  ativo: 'sucesso', aprovado: 'sucesso', pago: 'sucesso', concluida: 'sucesso', entregue: 'sucesso', concluido: 'sucesso', paga: 'sucesso',
  agendada: 'destaque', enviado: 'destaque', em_andamento: 'destaque', pendente: 'alerta', aguardando_pagamento: 'alerta',
  aberta: 'alerta', pausado: 'neutro', esgotado: 'alerta', rascunho: 'neutro',
  recusado: 'perigo', cancelado: 'perigo', cancelada: 'perigo', inativo: 'perigo', expirado: 'neutro',
}[status] || 'neutro')

export function Barra({ valor, rotulo, className = '' }) {
  const v = Math.max(0, Math.min(100, Math.round(valor || 0)))
  return (
    <div className={className}>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-creme-escuro" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={rotulo}>
        <div className="h-full rounded-full bg-terracota transition-all" style={{ width: `${v}%` }} />
      </div>
    </div>
  )
}

export function Carregando({ texto = 'Carregando…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-tinta-suave" role="status">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {texto}
    </div>
  )
}

export function Vazio({ icone: Icone, titulo, texto, acao }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-areia bg-white/60 px-6 py-12 text-center">
      {Icone && <Icone className="mb-3 h-10 w-10 text-tinta-fraca" aria-hidden />}
      <p className="font-display text-lg font-bold">{titulo}</p>
      {texto && <p className="mt-1 max-w-md text-tinta-suave">{texto}</p>}
      {acao && <div className="mt-5">{acao}</div>}
    </div>
  )
}

export function ErroCarga({ erro, tentar }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
      {erro?.message || 'Não foi possível carregar.'}{' '}
      {tentar && <button type="button" className="font-semibold underline" onClick={tentar}>Tentar de novo</button>}
    </div>
  )
}

export function Modal({ aberto, aoFechar, titulo, children, largura = 'max-w-lg' }) {
  useEffect(() => {
    if (!aberto) return undefined
    const esc = (e) => e.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [aberto, aoFechar])
  if (!aberto) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-tinta/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div role="dialog" aria-modal="true" aria-label={titulo} className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl ${largura}`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-xl font-extrabold">{titulo}</h2>
          <button type="button" onClick={aoFechar} className="rounded-lg p-1 text-tinta-fraca hover:bg-creme-escuro hover:text-tinta" aria-label="Fechar"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Indicador({ rotulo, valor, detalhe, icone: Icone }) {
  return (
    <Cartao className="!p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-tinta-fraca">{rotulo}</p>
        {Icone && <Icone className="h-5 w-5 text-terracota" aria-hidden />}
      </div>
      <p className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">{valor}</p>
      {detalhe && <p className="mt-1 text-sm text-tinta-suave">{detalhe}</p>}
    </Cartao>
  )
}

/** Barras horizontais de série única (magnitude): um tom, rótulo e valor em cor de texto. */
export function BarrasHorizontais({ dados, formatar = (v) => v, titulo, maximo: escala }) {
  // Sem escala fixa, a maior barra ocupa a largura toda; percentuais usam escala 100.
  const maximo = escala || Math.max(1, ...dados.map((d) => d.valor))
  if (!dados.length) return <p className="text-sm text-tinta-fraca">Sem dados ainda.</p>
  return (
    <figure>
      {titulo && <figcaption className="mb-3 text-sm font-semibold text-tinta-suave">{titulo}</figcaption>}
      <ul className="space-y-2.5">
        {dados.map((d) => (
          <li key={d.rotulo} className="group grid grid-cols-[minmax(90px,140px)_1fr_auto] items-center gap-3 text-sm" title={`${d.rotulo}: ${formatar(d.valor)}`}>
            <span className="truncate text-tinta-suave">{d.rotulo}</span>
            <span className="h-3 rounded-r bg-creme-escuro">
              <span className="block h-full rounded-r bg-terracota/85 transition group-hover:bg-terracota" style={{ width: `${(d.valor / maximo) * 100}%`, minWidth: d.valor ? 4 : 0 }} />
            </span>
            <span className="tabular-nums font-semibold">{formatar(d.valor)}</span>
          </li>
        ))}
      </ul>
    </figure>
  )
}
