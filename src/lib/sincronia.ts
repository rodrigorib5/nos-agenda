import type { RealtimeChannel } from '@supabase/supabase-js'
import { banco, gravarMeta, lerMeta } from './banco'
import { supabase } from './supabase'
import type { Evento, EventoExterno, Item, Lar, Membro } from './tipos'

type Tabela = 'events' | 'items'
type Linha = Evento | Item

// Campos que o servidor carimba e o cliente não manda
const SO_SERVIDOR = ['household_id', 'created_by', 'updated_by', 'created_at', 'updated_at', '_pendente']

type Ouvinte = (estado: EstadoSincronia) => void
export interface EstadoSincronia {
  online: boolean
  pendentes: number
  sincronizando: boolean
  ultimoErro: string | null
}

let estado: EstadoSincronia = {
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  pendentes: 0,
  sincronizando: false,
  ultimoErro: null,
}
const ouvintes = new Set<Ouvinte>()

function publicar(parcial: Partial<EstadoSincronia>) {
  estado = { ...estado, ...parcial }
  ouvintes.forEach((o) => o(estado))
}

export function ouvirSincronia(o: Ouvinte) {
  ouvintes.add(o)
  o(estado)
  return () => ouvintes.delete(o)
}

async function contarPendentes() {
  publicar({ pendentes: await banco.saida.count() })
}

/** Grava localmente na hora e enfileira para o servidor. */
export async function salvar<T extends Linha>(tabela: Tabela, linha: T) {
  const local = { ...linha, _pendente: 1 as const, updated_at: new Date().toISOString() }
  const enviar: Record<string, unknown> = { ...linha }
  for (const c of SO_SERVIDOR) delete enviar[c]
  await banco.transaction('rw', banco.table(tabela), banco.saida, async () => {
    const atual = await banco.table(tabela).get(linha.id)
    await banco.table(tabela).put({ ...atual, ...local })
    await banco.saida.add({ tabela, id: linha.id, linha: enviar })
  })
  void contarPendentes()
  void enviarFila()
}

let enviando: Promise<void> | null = null

export function enviarFila(): Promise<void> {
  if (!enviando) {
    enviando = enviarFilaAgora().finally(() => {
      enviando = null
    })
  }
  return enviando
}

async function enviarFilaAgora() {
  if (!navigator.onLine) return
  const { data } = await supabase.auth.getSession()
  if (!data.session) return
  publicar({ sincronizando: true })
  try {
    for (;;) {
      const proxima = await banco.saida.orderBy('seq').first()
      if (!proxima) break
      const { data: volta, error } = await supabase.from(proxima.tabela).upsert(proxima.linha).select().single()
      if (error) {
        // Sem rede: tenta depois. Erro do servidor (regra/validação): descarta para não travar a fila.
        const rede = !error.code || error.message?.includes('fetch')
        if (rede) {
          publicar({ ultimoErro: 'Sem conexão. Tudo salvo no aparelho.' })
          return
        }
        console.error('descartado', proxima, error)
        publicar({ ultimoErro: 'Uma alteração não pôde ser salva no servidor.' })
        await banco.saida.delete(proxima.seq!)
        continue
      }
      await banco.transaction('rw', banco.table(proxima.tabela), banco.saida, async () => {
        await banco.saida.delete(proxima.seq!)
        const aindaNaFila = await banco.saida.where('id').equals(proxima.id).count()
        if (!aindaNaFila) await banco.table(proxima.tabela).put({ ...volta, _pendente: 0 })
      })
      publicar({ ultimoErro: null })
    }
  } catch (e) {
    console.warn('fila parada', e)
  } finally {
    publicar({ sincronizando: false })
    void contarPendentes()
  }
}

/** Aplica uma linha vinda do servidor, sem atropelar edição local ainda na fila. */
async function aplicar(tabela: Tabela, linha: Linha) {
  await banco.transaction('rw', banco.table(tabela), banco.saida, async () => {
    const naFila = await banco.saida.where('id').equals(linha.id).count()
    if (naFila) return
    await banco.table(tabela).put({ ...linha, _pendente: 0 })
  })
}

async function puxarTabela(tabela: Tabela) {
  const chave = `cursor:${tabela}`
  const cursor = await lerMeta<string>(chave)
  let q = supabase.from(tabela).select('*').order('updated_at', { ascending: true }).limit(1000)
  // 5 s de sobreposição para não perder transações que gravaram fora de ordem
  if (cursor) q = q.gt('updated_at', new Date(Date.parse(cursor) - 5000).toISOString())
  const { data, error } = await q
  if (error) throw error
  for (const linha of data as Linha[]) await aplicar(tabela, linha)
  if (data.length) await gravarMeta(chave, (data[data.length - 1] as Linha).updated_at)
  if (data.length === 1000) await puxarTabela(tabela)
  return data as Linha[]
}

export async function puxarLar(): Promise<Lar | null> {
  const { data: membros, error } = await supabase.from('members').select('user_id, household_id, slot, display_name')
  if (error) throw error
  await banco.transaction('rw', banco.members, async () => {
    await banco.members.clear()
    await banco.members.bulkPut(membros as Membro[])
  })
  const { data: lar } = await supabase.from('households').select('id, invite_code').maybeSingle()
  await banco.transaction('rw', banco.lar, async () => {
    await banco.lar.clear()
    if (lar) await banco.lar.put(lar as Lar)
  })
  return (lar as Lar) ?? null
}

/** Eventos do Google: poucos e trocados em bloco pelo servidor, então vêm inteiros. */
export async function puxarExternos() {
  const { data, error } = await supabase
    .from('external_events')
    .select('id, user_id, owner, title, starts_at, ends_at, all_day, location')
    .gte('ends_at', new Date(Date.now() - 31 * 86_400_000).toISOString())
    .limit(5000)
  if (error) throw error
  await banco.transaction('rw', banco.externos, async () => {
    await banco.externos.clear()
    await banco.externos.bulkPut(data as EventoExterno[])
  })
}

export async function puxar() {
  if (!navigator.onLine) return
  const { data } = await supabase.auth.getSession()
  if (!data.session) return
  publicar({ sincronizando: true })
  try {
    await enviarFila()
    await puxarLar()
    const ev = await puxarTabela('events')
    await puxarTabela('items')
    await puxarExternos()
    // Na primeira carga deste aparelho, tudo que já existia conta como visto
    if (!(await lerMeta<boolean>('ja-sincronizou'))) {
      const vistos: Record<string, string> = {}
      for (const l of ev) if (l.updated_at) vistos[l.id] = l.updated_at
      await gravarMeta('vistos', vistos)
      await gravarMeta('ja-sincronizou', true)
    }
    publicar({ ultimoErro: null })
  } catch (e) {
    console.warn('puxar falhou', e)
  } finally {
    publicar({ sincronizando: false })
  }
}

let canal: RealtimeChannel | null = null

export function ligarTempoReal(lar: string) {
  if (canal) return
  canal = supabase
    .channel(`lar:${lar}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'events', filter: `household_id=eq.${lar}` }, (p) => {
      if (p.new && 'id' in p.new) void aplicar('events', p.new as Evento)
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'items', filter: `household_id=eq.${lar}` }, (p) => {
      if (p.new && 'id' in p.new) void aplicar('items', p.new as Item)
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: `household_id=eq.${lar}` }, () => {
      void puxarLar()
    })
    .subscribe((status) => {
      // ao reconectar, busca o que perdeu enquanto estava fora
      if (status === 'SUBSCRIBED') void puxar()
    })
}

export function desligarTempoReal() {
  if (canal) void supabase.removeChannel(canal)
  canal = null
}

let iniciado = false
export function iniciarSincronia() {
  if (iniciado) return
  iniciado = true
  window.addEventListener('online', () => {
    publicar({ online: true })
    void puxar()
  })
  window.addEventListener('offline', () => publicar({ online: false }))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void puxar()
  })
  setInterval(() => {
    if (document.visibilityState === 'visible') void enviarFila()
  }, 30_000)
  void contarPendentes()
}
