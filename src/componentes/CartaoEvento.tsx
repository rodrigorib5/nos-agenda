import { CalendarSync, CloudOff, MapPin, Repeat } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { marcarVisto, novidade, type Oc } from '../lib/agenda'
import type { Pessoas } from '../lib/ganchos'
import { chaveDoDia, hhmm, type DiaChave } from '../lib/tempo'
import { Selo } from './Selo'

interface Props {
  oc: Oc
  dia: DiaChave
  pessoas: Pessoas
  meuId: string
  vistos: Record<string, string> | undefined
  onAbrir: (oc: Oc) => void
}

export function CartaoEvento({ oc, dia, pessoas, meuId, vistos, onAbrir }: Props) {
  const ev = oc.evento
  const nova = novidade(ev, meuId, vistos)
  const ref = useRef<HTMLButtonElement>(null)

  // Fica aceso até ficar 2,5 s na tela; então conta como visto e apaga devagar.
  useEffect(() => {
    if (!nova || !ref.current) return
    let t: ReturnType<typeof setTimeout> | undefined
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && document.visibilityState === 'visible') {
          t = setTimeout(() => void marcarVisto(ev.id, ev.updated_at!), 2500)
        } else if (t) clearTimeout(t)
      },
      { threshold: 0.8 },
    )
    io.observe(ref.current)
    return () => {
      io.disconnect()
      if (t) clearTimeout(t)
    }
  }, [nova, ev.id, ev.updated_at])

  const quem = pessoas.nome(ev.owner)
  const autor = ev.updated_by === pessoas.outro?.user_id ? pessoas.outro?.display_name : undefined
  const comecaAntes = oc.dia < dia
  const terminaDepois = chaveDoDia(oc.fim) > dia
  const corAutor = pessoas.outro?.slot === 2 ? 'var(--p2)' : 'var(--p1)'
  const fundoAutor = pessoas.outro?.slot === 2 ? 'var(--p2-suave)' : 'var(--p1-suave)'

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => onAbrir(oc)}
      className={`grid w-full grid-cols-[56px_1fr_auto] items-center gap-3 rounded-[10px] border p-3 text-left transition-[border-color,background-color] duration-700 ease-saida active:brightness-95 ${
        ev._pendente === 1 ? 'border-dashed' : ''
      }`}
      style={{
        borderColor: nova ? corAutor : 'var(--rejunte)',
        backgroundColor: nova ? fundoAutor : 'var(--placa)',
      }}
      aria-label={`${ev.title}, ${ev.all_day ? 'dia todo' : hhmm(oc.inicio)}, ${quem}${nova ? `, ${autor ?? 'alguém'} ${nova}` : ''}`}
    >
      <span className="condensado leading-tight">
        {ev.all_day ? (
          <span className="text-[13px] font-bold text-tinta-2">Dia todo</span>
        ) : comecaAntes ? (
          <span className="text-[13px] font-bold text-tinta-2">até {hhmm(oc.fim)}</span>
        ) : (
          <>
            <span className="block text-[17px] font-bold">{hhmm(oc.inicio)}</span>
            {ev.ends_at && !terminaDepois && <span className="block text-[13px] font-medium text-tinta-2">{hhmm(oc.fim)}</span>}
          </>
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[16px] font-semibold">{ev.title}</span>
        {(ev.location || ev.repeat !== 'none' || ev.externo) && (
          <span className="mt-0.5 flex items-center gap-2 text-[13px] text-tinta-2">
            {ev.location && (
              <span className="flex min-w-0 items-center gap-1">
                <MapPin size={13} aria-hidden="true" className="shrink-0" />
                <span className="truncate">{ev.location}</span>
              </span>
            )}
            {ev.repeat !== 'none' && <Repeat size={13} aria-label="Repete" className="shrink-0" />}
            {ev.externo && (
              <span className="flex shrink-0 items-center gap-1 rounded-[3px] border border-rejunte px-1 text-[11px] font-bold tracking-[0.02em]">
                <CalendarSync size={11} aria-hidden="true" /> Google
              </span>
            )}
          </span>
        )}
        {nova && (
          <span className="mt-1 block text-[12px] font-bold" style={{ color: corAutor }}>
            {autor ?? 'Alguém'} {nova}
          </span>
        )}
        {ev._pendente === 1 && (
          <span className="mt-1 flex items-center gap-1 text-[12px] font-semibold text-tinta-2">
            <CloudOff size={12} aria-hidden="true" /> Só neste aparelho por enquanto
          </span>
        )}
      </span>
      <Selo slot={ev.owner} nome={quem} />
    </button>
  )
}
