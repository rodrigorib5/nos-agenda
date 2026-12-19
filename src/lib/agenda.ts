import { useLiveQuery } from 'dexie-react-hooks'
import { banco, gravarMeta } from './banco'
import { somarDias, tocaDia, type DiaChave, type Ocorrencia } from './tempo'
import type { Evento } from './tipos'
import type { Marcas } from '../componentes/Ladrilho'

export type Oc = Ocorrencia<Evento>

export function marcasPorDia(ocs: Oc[], de: DiaChave, ate: DiaChave) {
  const m = new Map<DiaChave, Marcas & { total: number }>()
  for (let d = de; d <= ate; d = somarDias(d, 1)) m.set(d, { p1: false, p2: false, nos: false, total: 0 })
  for (const o of ocs) {
    let d = o.dia < de ? de : o.dia
    for (; d <= ate; d = somarDias(d, 1)) {
      if (!tocaDia(o, d)) break
      const x = m.get(d)!
      x.total++
      if (o.evento.owner === 1) x.p1 = true
      else if (o.evento.owner === 2) x.p2 = true
      else x.nos = true
    }
  }
  return m
}

/** Mapa id → updated_at já visto por mim. */
export function useVistos() {
  return useLiveQuery(async () => ((await banco.meta.get('vistos'))?.valor as Record<string, string>) ?? {}, [])
}

export async function marcarVisto(id: string, quando: string) {
  await banco.transaction('rw', banco.meta, async () => {
    const atual = ((await banco.meta.get('vistos'))?.valor as Record<string, string>) ?? {}
    atual[id] = quando
    await gravarMeta('vistos', atual)
  })
}

/** O outro criou ou mudou e eu ainda não vi? */
export function novidade(ev: Evento, meuId: string | undefined, vistos: Record<string, string> | undefined) {
  if (!vistos || !meuId || !ev.updated_by || ev.updated_by === meuId || !ev.updated_at || ev._pendente) return null
  const visto = vistos[ev.id]
  if (visto && visto >= ev.updated_at) return null
  const criado = ev.created_at && Math.abs(Date.parse(ev.updated_at) - Date.parse(ev.created_at)) < 3000
  return criado ? 'adicionou' : 'mudou'
}
