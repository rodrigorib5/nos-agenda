import { Bell, MapPin, Repeat, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { Oc } from '../lib/agenda'
import type { Pessoas } from '../lib/ganchos'
import { salvar } from '../lib/sincronia'
import { sugerirEventos } from '../lib/sugestoes'
import { chaveDoDia, hhmm, instante, somarDias, diferencaDias, type DiaChave, type Repeticao } from '../lib/tempo'
import type { Evento, Slot } from '../lib/tipos'
import { Folha } from './Folha'
import { Selo } from './Selo'

interface Props {
  aberta: boolean
  /** ocorrência sendo editada, ou null para novo */
  oc: Oc | null
  diaInicial: DiaChave
  /** tudo que já está na agenda, para sugerir nomes repetidos */
  eventos: Evento[]
  pessoas: Pessoas
  notificacoesAtivas: boolean
  onFechar: () => void
}

const REPETE: { v: Repeticao; t: string }[] = [
  { v: 'none', t: 'Não repete' },
  { v: 'daily', t: 'Todo dia' },
  { v: 'weekly', t: 'Toda semana' },
  { v: 'monthly', t: 'Todo mês' },
  { v: 'yearly', t: 'Todo ano' },
]

const LEMBRETE: { v: number | null; t: string }[] = [
  { v: null, t: 'Sem lembrete' },
  { v: 0, t: 'Na hora' },
  { v: 10, t: '10 min antes' },
  { v: 30, t: '30 min antes' },
  { v: 60, t: '1 hora antes' },
  { v: 120, t: '2 horas antes' },
  { v: 1440, t: '1 dia antes' },
  { v: 10080, t: '1 semana antes' },
]

function proximaHoraCheia(): string {
  const agora = hhmm(new Date())
  const h = Math.min(23, Number(agora.slice(0, 2)) + 1)
  return `${String(h).padStart(2, '0')}:00`
}

function somarHora(h: string, min: number): string {
  const [a, b] = h.split(':').map(Number)
  const t = Math.min(23 * 60 + 59, a * 60 + b + min)
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

const campo =
  'w-full rounded-[8px] border border-rejunte bg-placa px-3 py-3 text-[16px] text-tinta placeholder:text-tinta-2 focus:border-ativo focus:outline-none'

export function EditorEvento({ aberta, oc, diaInicial, eventos, pessoas, notificacoesAtivas, onFechar }: Props) {
  const ev = oc?.evento
  const [titulo, setTitulo] = useState('')
  const [dono, setDono] = useState<Slot | null>(null)
  const [dia, setDia] = useState(diaInicial)
  const [diaFim, setDiaFim] = useState(diaInicial)
  const [diaTodo, setDiaTodo] = useState(false)
  const [ini, setIni] = useState('09:00')
  const [fim, setFim] = useState('10:00')
  const [repete, setRepete] = useState<Repeticao>('none')
  const [ate, setAte] = useState('')
  const [lembrete, setLembrete] = useState<number | null>(30)
  const [local, setLocal] = useState('')
  const [notas, setNotas] = useState('')
  const [confirmarApagar, setConfirmarApagar] = useState(false)
  const [erro, setErro] = useState('')
  const [listando, setListando] = useState(false)
  const [marcada, setMarcada] = useState(-1)
  /** campos que a pessoa já mexeu: a sugestão não passa por cima deles */
  const mexidos = useRef(new Set<string>())

  const sugestoes = aberta && !ev && listando ? sugerirEventos(eventos, titulo) : []

  useEffect(() => {
    if (!aberta) return
    setConfirmarApagar(false)
    setErro('')
    setListando(false)
    mexidos.current.clear()
    if (ev) {
      const i = new Date(ev.starts_at)
      const f = ev.ends_at ? new Date(ev.ends_at) : i
      setTitulo(ev.title)
      setDono(ev.owner)
      setDia(chaveDoDia(i))
      setDiaTodo(ev.all_day)
      setDiaFim(ev.all_day ? somarDias(chaveDoDia(f), -1) : chaveDoDia(f))
      setIni(hhmm(i))
      setFim(hhmm(f))
      setRepete(ev.repeat)
      setAte(ev.repeat_until ?? '')
      setLembrete(ev.reminder_minutes)
      setLocal(ev.location ?? '')
      setNotas(ev.notes ?? '')
    } else {
      const h = proximaHoraCheia()
      setTitulo('')
      setDono(pessoas.eu?.slot ?? null)
      setDia(diaInicial)
      setDiaFim(diaInicial)
      setDiaTodo(false)
      setIni(h)
      setFim(somarHora(h, 60))
      setRepete('none')
      setAte('')
      setLembrete(30)
      setLocal('')
      setNotas('')
    }
  }, [aberta, ev, diaInicial, pessoas.eu?.slot])

  function mudarIni(v: string) {
    // mantém a duração ao mover o início
    const dur = diferencaMin(ini, fim)
    setIni(v)
    if (diaFim === dia) setFim(somarHora(v, Math.max(dur, 0)))
  }

  function mudarDia(v: string) {
    if (!v) return
    const n = diferencaDias(diaFim, dia)
    setDia(v)
    setDiaFim(somarDias(v, Math.max(0, n)))
  }

  /** Repete um evento já criado: nome e detalhes vêm dele, o dia continua o escolhido. */
  function usarSugestao(s: Evento) {
    const livre = (...ids: string[]) => !ids.some((id) => mexidos.current.has(id))
    setTitulo(s.title)
    setErro('')
    setListando(false)
    if (livre('dono')) setDono(s.owner)
    if (livre('ev-local')) setLocal(s.location ?? '')
    if (livre('ev-lembrete')) setLembrete(s.reminder_minutes)
    if (livre('dia-todo', 'ev-ini', 'ev-fim', 'ev-dia-fim')) {
      const i = new Date(s.starts_at)
      const f = s.ends_at ? new Date(s.ends_at) : i
      const ultimo = s.all_day && s.ends_at ? somarDias(chaveDoDia(f), -1) : chaveDoDia(f)
      setDiaTodo(s.all_day)
      setDiaFim(somarDias(dia, Math.max(0, diferencaDias(ultimo, chaveDoDia(i)))))
      if (!s.all_day) {
        setIni(hhmm(i))
        setFim(hhmm(f))
      }
    }
  }

  function teclaNoTitulo(e: KeyboardEvent<HTMLInputElement>) {
    if (!sugestoes.length || e.nativeEvent.isComposing) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const n = sugestoes.length
      setMarcada((m) => (e.key === 'ArrowDown' ? (m + 1) % n : m <= 0 ? n - 1 : m - 1))
    } else if (e.key === 'Enter' && sugestoes[marcada]) {
      e.preventDefault()
      usarSugestao(sugestoes[marcada])
    } else if (e.key === 'Escape') {
      e.preventDefault() // fecha só a lista, não a folha
      setListando(false)
    }
  }

  async function gravar() {
    const t = titulo.trim()
    if (!t) {
      setErro('Dê um nome ao evento.')
      return
    }
    let inicio: Date
    let termino: Date
    if (diaTodo) {
      inicio = instante(dia)
      termino = instante(somarDias(diaFim < dia ? dia : diaFim, 1))
    } else {
      inicio = instante(dia, ini)
      termino = instante(diaFim < dia ? dia : diaFim, fim)
      if (termino <= inicio) termino = new Date(inicio.getTime() + 60 * 60_000)
    }
    const linha: Evento = {
      ...(ev ?? {}),
      id: ev?.id ?? crypto.randomUUID(),
      title: t,
      owner: dono,
      starts_at: inicio.toISOString(),
      ends_at: termino.toISOString(),
      all_day: diaTodo,
      location: local.trim() || null,
      notes: notas.trim() || null,
      repeat: repete,
      repeat_until: repete !== 'none' && ate ? ate : null,
      exdates: ev?.exdates ?? [],
      reminder_minutes: lembrete,
      deleted: false,
    }
    await salvar('events', linha)
    navigator.vibrate?.(8)
    onFechar()
  }

  async function apagar(soEste: boolean) {
    if (!ev || !oc) return
    if (soEste) await salvar('events', { ...ev, exdates: [...(ev.exdates ?? []), oc.dia] })
    else await salvar('events', { ...ev, deleted: true })
    onFechar()
  }

  const opcoesDono: { slot: Slot | null; nome: string }[] = [
    ...(pessoas.eu ? [{ slot: pessoas.eu.slot, nome: pessoas.eu.display_name }] : []),
    ...(pessoas.outro ? [{ slot: pessoas.outro.slot, nome: pessoas.outro.display_name }] : []),
    { slot: null, nome: 'Nós dois' },
  ]

  return (
    <Folha
      aberta={aberta}
      titulo={ev ? 'Editar evento' : 'Novo evento'}
      onFechar={onFechar}
      rodape={
        <div className="flex gap-2 pb-3">
          {ev && (
            <button
              type="button"
              onClick={() => setConfirmarApagar((x) => !x)}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-[10px] border border-rejunte text-erro active:bg-placa"
              aria-label="Apagar evento"
              aria-expanded={confirmarApagar}
            >
              <Trash2 size={20} />
            </button>
          )}
          <button
            type="submit"
            form="form-evento"
            className="h-12 flex-1 rounded-[10px] bg-acao text-[16px] font-bold text-garrafa-tinta active:brightness-110"
          >
            {ev ? 'Salvar' : 'Adicionar'}
          </button>
        </div>
      }
    >
      <form
        id="form-evento"
        onSubmit={(e) => {
          e.preventDefault()
          void gravar()
        }}
        onChange={(e) => {
          const c = e.target as unknown as HTMLInputElement
          mexidos.current.add(c.name || c.id)
        }}
        className="flex flex-col gap-5 pt-2"
      >
        {confirmarApagar && ev && (
          <div className="rounded-[10px] border border-erro/40 bg-placa p-3" role="group" aria-label="Apagar">
            <p className="text-[15px] font-semibold">Apagar “{ev.title}”?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {ev.repeat !== 'none' && (
                <button type="button" onClick={() => void apagar(true)} className="h-11 rounded-[8px] border border-rejunte px-4 font-semibold active:bg-chao">
                  Só este dia
                </button>
              )}
              <button type="button" onClick={() => void apagar(false)} className="h-11 rounded-[8px] bg-erro px-4 font-semibold text-white">
                {ev.repeat !== 'none' ? 'Todas as vezes' : 'Apagar'}
              </button>
            </div>
          </div>
        )}

        <div className="relative">
          <label htmlFor="ev-titulo" className="sr-only">
            Título
          </label>
          <input
            id="ev-titulo"
            data-foco-inicial={!ev ? '' : undefined}
            value={titulo}
            onChange={(e) => {
              setTitulo(e.target.value)
              setErro('')
              setListando(true)
              setMarcada(-1)
            }}
            onKeyDown={teclaNoTitulo}
            onBlur={() => setListando(false)}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={sugestoes.length > 0}
            aria-controls="ev-sugestoes"
            aria-activedescendant={sugestoes[marcada] ? `ev-sugestao-${marcada}` : undefined}
            placeholder="O que vai acontecer?"
            enterKeyHint="done"
            autoComplete="off"
            className={`${campo} py-3.5 text-[20px] font-semibold`}
            aria-invalid={!!erro}
            aria-describedby={erro ? 'ev-erro' : undefined}
          />
          {erro && (
            <p id="ev-erro" className="mt-1.5 text-[14px] font-semibold text-erro">
              {erro}
            </p>
          )}
          {sugestoes.length > 0 && (
            <ul
              id="ev-sugestoes"
              role="listbox"
              aria-label="Eventos que você já criou"
              className="absolute inset-x-0 top-full z-10 mt-2 overflow-hidden rounded-[10px] border border-tinta-2 bg-placa"
            >
              {sugestoes.map((s, i) => (
                <li
                  key={s.id}
                  id={`ev-sugestao-${i}`}
                  role="option"
                  aria-selected={i === marcada}
                  onMouseDown={(e) => e.preventDefault()} // o campo não perde o foco antes do toque
                  onClick={() => usarSugestao(s)}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 select-none active:bg-chao ${i > 0 ? 'border-t border-rejunte' : ''} ${i === marcada ? 'bg-chao' : ''}`}
                >
                  <Selo slot={s.owner} nome={pessoas.nome(s.owner)} tamanho={24} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px] font-semibold">{s.title}</span>
                    {s.location && <span className="block truncate text-[13px] text-tinta-2">{s.location}</span>}
                  </span>
                  <span className="shrink-0 text-[14px] text-tinta-2">{s.all_day ? 'Dia todo' : hhmm(new Date(s.starts_at))}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <fieldset>
          <legend className="mb-2 text-[13px] font-bold text-tinta-2">De quem é</legend>
          <div className="grid grid-cols-3 gap-2">
            {opcoesDono.map((o) => {
              const ativo = dono === o.slot
              return (
                <label
                  key={String(o.slot)}
                  className={`flex h-[72px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[10px] border px-2 transition-colors duration-150 ${
                    ativo ? 'border-tinta bg-placa' : 'border-rejunte bg-transparent'
                  }`}
                >
                  <input type="radio" name="dono" className="sr-only" checked={ativo} onChange={() => setDono(o.slot)} />
                  <Selo slot={o.slot} nome={o.nome} tamanho={24} />
                  <span className={`max-w-full truncate text-[14px] ${ativo ? 'font-bold' : 'font-medium'}`}>{o.nome}</span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-[13px] font-bold text-tinta-2">Quando</legend>
          <label className="flex h-11 items-center justify-between">
            <span className="text-[16px] font-medium">Dia todo</span>
            <Interruptor
              ligado={diaTodo}
              onMudar={(v) => {
                mexidos.current.add('dia-todo')
                setDiaTodo(v)
              }}
              rotulo="Dia todo"
            />
          </label>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Rotulo id="ev-dia" texto="Começa">
              <input id="ev-dia" type="date" value={dia} onChange={(e) => mudarDia(e.target.value)} className={campo} required />
            </Rotulo>
            {!diaTodo && (
              <Rotulo id="ev-ini" texto="às">
                <input id="ev-ini" type="time" value={ini} onChange={(e) => mudarIni(e.target.value)} className={`${campo} w-[116px]`} required />
              </Rotulo>
            )}
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Rotulo id="ev-dia-fim" texto="Termina">
              <input id="ev-dia-fim" type="date" value={diaFim} min={dia} onChange={(e) => e.target.value && setDiaFim(e.target.value)} className={campo} />
            </Rotulo>
            {!diaTodo && (
              <Rotulo id="ev-fim" texto="às">
                <input id="ev-fim" type="time" value={fim} onChange={(e) => setFim(e.target.value)} className={`${campo} w-[116px]`} />
              </Rotulo>
            )}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-2">
          <Rotulo id="ev-repetir" texto="Repetir" icone={<Repeat size={13} aria-hidden="true" />}>
            <select id="ev-repetir" value={repete} onChange={(e) => setRepete(e.target.value as Repeticao)} className={campo}>
              {REPETE.map((r) => (
                <option key={r.v} value={r.v}>
                  {r.t}
                </option>
              ))}
            </select>
          </Rotulo>
          <Rotulo id="ev-lembrete" texto="Lembrete" icone={<Bell size={13} aria-hidden="true" />}>
            <select
              id="ev-lembrete"
              value={lembrete === null ? '' : String(lembrete)}
              onChange={(e) => setLembrete(e.target.value === '' ? null : Number(e.target.value))}
              className={campo}
            >
              {LEMBRETE.map((r) => (
                <option key={String(r.v)} value={r.v === null ? '' : String(r.v)}>
                  {r.t}
                </option>
              ))}
            </select>
          </Rotulo>
        </div>
        {repete !== 'none' && (
          <Rotulo id="ev-ate" texto="Repetir até (opcional)">
            <input id="ev-ate" type="date" value={ate} min={dia} onChange={(e) => setAte(e.target.value)} className={campo} />
          </Rotulo>
        )}
        {lembrete !== null && !notificacoesAtivas && (
          <p className="-mt-2 text-[13px] text-tinta-2">Para receber o lembrete neste aparelho, ative as notificações na aba Nós.</p>
        )}

        <Rotulo id="ev-local" texto="Local" icone={<MapPin size={13} aria-hidden="true" />}>
          <input id="ev-local" value={local} onChange={(e) => setLocal(e.target.value)} placeholder="Opcional" className={campo} autoComplete="off" />
        </Rotulo>
        <Rotulo id="ev-notas" texto="Observação">
          <textarea id="ev-notas" value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Opcional" rows={2} className={`${campo} resize-none`} />
        </Rotulo>
      </form>
    </Folha>
  )
}

function diferencaMin(a: string, b: string) {
  const [h1, m1] = a.split(':').map(Number)
  const [h2, m2] = b.split(':').map(Number)
  return h2 * 60 + m2 - (h1 * 60 + m1)
}

function Rotulo({ id, texto, icone, children }: { id: string; texto: string; icone?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-center gap-1 text-[13px] font-bold text-tinta-2">
        {icone}
        {texto}
      </label>
      {children}
    </div>
  )
}

export function Interruptor({ ligado, onMudar, rotulo }: { ligado: boolean; onMudar: (v: boolean) => void; rotulo: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      onClick={() => onMudar(!ligado)}
      className={`relative h-8 w-[52px] shrink-0 rounded-full transition-colors duration-200 ${ligado ? 'bg-acao' : 'bg-rejunte'}`}
    >
      <span
        className={`absolute top-1 left-1 h-6 w-6 rounded-[4px] bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform duration-200 ease-saida ${
          ligado ? 'translate-x-5' : ''
        }`}
      />
    </button>
  )
}
