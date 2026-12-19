import { Check, ChevronDown, Plus, X } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type RefObject } from 'react'
import { Casca, SinalSincronia } from '../componentes/Casca'
import { banco } from '../lib/banco'
import { salvar } from '../lib/sincronia'
import type { Item, Lista } from '../lib/tipos'

const NOMES: Record<Lista, { titulo: string; placeholder: string; feitos: string; vazio: string }> = {
  compras: { titulo: 'Compras', placeholder: 'Adicionar às compras', feitos: 'No carrinho', vazio: 'Lista vazia. O que está faltando em casa?' },
  casa: { titulo: 'Casa', placeholder: 'Adicionar tarefa da casa', feitos: 'Feitas', vazio: 'Nenhuma pendência. Aproveitem.' },
}

interface Props {
  lista: Lista
  setLista: (l: Lista) => void
  campoRef: RefObject<HTMLInputElement | null>
}

export function Listas({ lista, setLista, campoRef }: Props) {
  const [texto, setTexto] = useState('')
  const [verFeitos, setVerFeitos] = useState(false)
  const itens = useLiveQuery(() => banco.items.where('list').equals(lista).filter((i) => !i.deleted).toArray(), [lista])
  const abertos = (itens ?? []).filter((i) => !i.done).sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? ''))
  const feitos = (itens ?? []).filter((i) => i.done).sort((a, b) => (b.updated_at ?? '').localeCompare(a.updated_at ?? ''))
  const n = NOMES[lista]

  async function adicionar() {
    const t = texto.trim()
    if (!t) return
    setTexto('')
    await salvar('items', { id: crypto.randomUUID(), list: lista, title: t, done: false, deleted: false, created_at: new Date().toISOString() } as Item)
    campoRef.current?.focus()
  }

  function alternar(i: Item) {
    navigator.vibrate?.(8)
    void salvar('items', { ...i, done: !i.done })
  }

  return (
    <>
      <Casca>
        <div className="flex items-center justify-between pt-2">
          <h1 className="text-[26px] leading-none font-extrabold">Listas</h1>
          <SinalSincronia />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-[8px] bg-garrafa-2 p-1" role="tablist" aria-label="Lista">
          {(['compras', 'casa'] as Lista[]).map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={lista === l}
              onClick={() => setLista(l)}
              className={`h-10 rounded-[6px] text-[15px] font-bold transition-colors duration-200 ${
                lista === l ? 'bg-garrafa-tinta text-garrafa' : 'text-garrafa-tinta/85'
              }`}
            >
              {NOMES[l].titulo}
            </button>
          ))}
        </div>
      </Casca>

      <form
        className="sticky top-0 z-10 flex gap-2 border-b border-rejunte bg-chao px-4 py-3"
        onSubmit={(e) => {
          e.preventDefault()
          void adicionar()
        }}
      >
        <label htmlFor="novo-item" className="sr-only">
          {n.placeholder}
        </label>
        <input
          id="novo-item"
          ref={campoRef}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder={n.placeholder}
          enterKeyHint="enter"
          autoComplete="off"
          className="h-12 min-w-0 flex-1 rounded-[10px] border border-rejunte bg-placa px-3 text-[16px] placeholder:text-tinta-2/70 focus:border-garrafa focus:outline-none"
        />
        <button
          type="submit"
          disabled={!texto.trim()}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-[10px] bg-acao text-garrafa-tinta transition-opacity disabled:opacity-40"
          aria-label="Adicionar"
        >
          <Plus size={22} />
        </button>
      </form>

      <main className="px-4 pt-2 pb-6">
        {itens && !abertos.length && <p className="py-8 text-center text-[15px] text-tinta-2">{n.vazio}</p>}
        <ul className="divide-y divide-rejunte">
          {abertos.map((i) => (
            <Linha key={i.id} item={i} onAlternar={alternar} />
          ))}
        </ul>

        {feitos.length > 0 && (
          <section className="mt-6">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setVerFeitos((v) => !v)}
                aria-expanded={verFeitos}
                className="-ml-2 flex h-11 items-center gap-1 rounded-full px-2 text-[14px] font-bold text-tinta-2"
              >
                <ChevronDown size={18} className={`transition-transform duration-200 ${verFeitos ? '' : '-rotate-90'}`} aria-hidden="true" />
                {n.feitos} ({feitos.length})
              </button>
              <button
                type="button"
                onClick={() => feitos.forEach((i) => void salvar('items', { ...i, deleted: true }))}
                className="-mr-2 h-11 rounded-full px-3 text-[14px] font-bold text-ativo active:bg-placa"
              >
                Limpar
              </button>
            </div>
            {verFeitos && (
              <ul className="divide-y divide-rejunte">
                {feitos.map((i) => (
                  <Linha key={i.id} item={i} onAlternar={alternar} onApagar={() => void salvar('items', { ...i, deleted: true })} />
                ))}
              </ul>
            )}
          </section>
        )}
      </main>
    </>
  )
}

function Linha({ item, onAlternar, onApagar }: { item: Item; onAlternar: (i: Item) => void; onApagar?: () => void }) {
  return (
    <li className="flex items-center">
      <button
        type="button"
        role="checkbox"
        aria-checked={item.done}
        onClick={() => onAlternar(item)}
        className="flex min-h-14 flex-1 items-center gap-3 py-2 text-left"
      >
        <span
          className={`grid h-7 w-7 shrink-0 place-items-center rounded-[5px] border-2 transition-colors duration-150 ${
            item.done ? 'border-acao bg-acao text-garrafa-tinta' : 'border-tinta-2/60 bg-placa'
          }`}
          aria-hidden="true"
        >
          {item.done && <Check size={18} strokeWidth={3} />}
        </span>
        <span className={`text-[17px] ${item.done ? 'text-tinta-2 line-through decoration-tinta-2/60' : 'font-medium'}`}>{item.title}</span>
      </button>
      {onApagar && (
        <button type="button" onClick={onApagar} className="grid h-11 w-11 place-items-center text-tinta-2" aria-label={`Remover ${item.title}`}>
          <X size={18} />
        </button>
      )}
    </li>
  )
}
