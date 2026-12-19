import { useLiveQuery } from 'dexie-react-hooks'
import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { banco } from './banco'
import { ouvirSincronia, type EstadoSincronia } from './sincronia'
import { supabase } from './supabase'
import { hoje as hojeAgora, type DiaChave } from './tempo'
import type { Evento, Membro, Slot } from './tipos'

export function useSessao() {
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return sessao
}

export function useSincronia() {
  const [e, setE] = useState<EstadoSincronia | null>(null)
  useEffect(() => {
    const desligar = ouvirSincronia(setE)
    return () => {
      desligar()
    }
  }, [])
  return e
}

export interface Pessoas {
  eu: Membro | undefined
  outro: Membro | undefined
  porSlot: (s: Slot | null) => Membro | undefined
  nome: (s: Slot | null) => string
}

export function usePessoas(meuId: string | undefined): Pessoas | undefined {
  const membros = useLiveQuery(() => banco.members.toArray(), [])
  if (!membros) return undefined
  const eu = membros.find((m) => m.user_id === meuId)
  const outro = membros.find((m) => m.user_id !== meuId)
  const porSlot = (s: Slot | null) => (s ? membros.find((m) => m.slot === s) : undefined)
  return {
    eu,
    outro,
    porSlot,
    nome: (s) => (s === null ? 'Nós dois' : (porSlot(s)?.display_name ?? (s === 1 ? 'Pessoa 1' : 'Pessoa 2'))),
  }
}

/** Dia de hoje que vira sozinho à meia-noite. */
export function useHoje(): DiaChave {
  const [d, setD] = useState(() => hojeAgora())
  useEffect(() => {
    const t = setInterval(() => setD(hojeAgora()), 30_000)
    const v = () => setD(hojeAgora())
    document.addEventListener('visibilitychange', v)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', v)
    }
  }, [])
  return d
}

export function useEventos() {
  return useLiveQuery(async () => {
    const [nossos, externos] = await Promise.all([banco.events.filter((e) => !e.deleted).toArray(), banco.externos.toArray()])
    const deFora: Evento[] = externos.map((x) => ({
      ...x,
      notes: null,
      repeat: 'none',
      repeat_until: null,
      exdates: [],
      reminder_minutes: null,
      deleted: false,
      externo: true,
    }))
    return [...nossos, ...deFora]
  }, [])
}
