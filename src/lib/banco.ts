import Dexie, { type Table } from 'dexie'
import type { Evento, EventoExterno, Item, Lar, Membro } from './tipos'

export interface Saida {
  seq?: number
  tabela: 'events' | 'items'
  id: string
  linha: Record<string, unknown>
}

export interface Meta {
  chave: string
  valor: unknown
}

class Banco extends Dexie {
  events!: Table<Evento, string>
  items!: Table<Item, string>
  members!: Table<Membro, string>
  lar!: Table<Lar, string>
  saida!: Table<Saida, number>
  meta!: Table<Meta, string>
  externos!: Table<EventoExterno, string>

  constructor() {
    super('nos')
    this.version(1).stores({
      events: 'id, updated_at',
      items: 'id, list, updated_at',
      members: 'user_id, slot',
      lar: 'id',
      saida: '++seq, id',
      meta: 'chave',
    })
    this.version(2).stores({ externos: 'id, user_id' })
  }
}

export const banco = new Banco()

export async function lerMeta<T>(chave: string): Promise<T | undefined> {
  return (await banco.meta.get(chave))?.valor as T | undefined
}

export function gravarMeta(chave: string, valor: unknown) {
  return banco.meta.put({ chave, valor })
}

/** Apaga todos os dados locais (ao sair). */
export async function limparTudo() {
  await Promise.all(banco.tables.map((t) => t.clear()))
}
