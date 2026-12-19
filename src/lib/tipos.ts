import type { EventoBase, Repeticao } from '../../supabase/functions/_shared/tempo'

export type Slot = 1 | 2

export interface Evento extends EventoBase {
  household_id?: string
  title: string
  owner: Slot | null
  location: string | null
  notes: string | null
  repeat: Repeticao
  reminder_minutes: number | null
  deleted: boolean
  created_by?: string | null
  updated_by?: string | null
  created_at?: string
  updated_at?: string
  /** 1 enquanto não chegou ao servidor (só local) */
  _pendente?: 0 | 1
  /** veio da agenda Google de alguém: só leitura */
  externo?: boolean
}

export interface EventoExterno {
  id: string
  user_id: string
  owner: Slot
  title: string
  starts_at: string
  ends_at: string
  all_day: boolean
  location: string | null
}

export interface Integracao {
  user_id: string
  ics_token: string
  google_url: string | null
  mostrar_titulos: boolean
  importado_em: string | null
  importados: number | null
  erro: string | null
}

export type Lista = 'compras' | 'casa'

export interface Item {
  id: string
  household_id?: string
  list: Lista
  title: string
  done: boolean
  deleted: boolean
  created_by?: string | null
  updated_by?: string | null
  created_at?: string
  updated_at?: string
  _pendente?: 0 | 1
}

export interface Membro {
  user_id: string
  household_id: string
  slot: Slot
  display_name: string
}

export interface Lar {
  id: string
  invite_code: string
}
