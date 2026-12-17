import { CheckCircle2, CircleAlert, X } from 'lucide-react'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const AvisoContext = createContext(null)

export function AvisoProvider({ children }) {
  const [avisos, setAvisos] = useState([])

  const fechar = useCallback((id) => setAvisos((a) => a.filter((x) => x.id !== id)), [])
  const mostrar = useCallback((texto, tipo = 'sucesso') => {
    const id = crypto.randomUUID()
    setAvisos((a) => [...a.slice(-3), { id, texto, tipo }])
    setTimeout(() => fechar(id), 4500)
  }, [fechar])

  const valor = useMemo(() => ({
    sucesso: (t) => mostrar(t, 'sucesso'),
    erro: (t) => mostrar(t?.message || t, 'erro'),
  }), [mostrar])

  return (
    <AvisoContext.Provider value={valor}>
      {children}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 sm:left-auto sm:right-4 sm:translate-x-0" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.id} role="status" className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${a.tipo === 'erro' ? 'border-red-200 bg-red-50 text-red-900' : 'border-salvia/30 bg-white text-tinta'}`}>
            {a.tipo === 'erro' ? <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-salvia" aria-hidden />}
            <span className="flex-1">{a.texto}</span>
            <button type="button" onClick={() => fechar(a.id)} aria-label="Fechar aviso" className="text-tinta-fraca hover:text-tinta"><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </AvisoContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAviso = () => useContext(AvisoContext)
