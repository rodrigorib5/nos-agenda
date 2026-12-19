import { CloudOff, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { useSincronia } from '../lib/ganchos'

/** Topo verde-garrafa comum às telas. */
export function Casca({ children }: { children: ReactNode }) {
  return <header className="pt-seguro bg-garrafa px-4 pb-4 text-garrafa-tinta">{children}</header>
}

/** Mostra só quando há algo a dizer: sem internet ou alterações esperando envio. */
export function SinalSincronia() {
  const s = useSincronia()
  if (!s) return null
  if (!s.online || s.pendentes > 0) {
    const texto = !s.online ? 'Sem internet' : `${s.pendentes} para enviar`
    return (
      <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-garrafa-2 px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap" role="status">
        <CloudOff size={13} aria-hidden="true" />
        {texto}
      </span>
    )
  }
  if (s.sincronizando) {
    return (
      <span className="flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-semibold opacity-70" role="status">
        <RefreshCw size={13} aria-hidden="true" className="animate-spin [animation-duration:1.6s]" />
        <span className="sr-only">Sincronizando</span>
      </span>
    )
  }
  return null
}
