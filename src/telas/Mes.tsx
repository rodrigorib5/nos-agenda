import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { CartaoEvento } from '../componentes/CartaoEvento'
import { Casca, SinalSincronia } from '../componentes/Casca'
import { Ladrilho } from '../componentes/Ladrilho'
import { marcasPorDia, useVistos, type Oc } from '../lib/agenda'
import type { Pessoas } from '../lib/ganchos'
import { LETRAS_SEMANA, diaDaSemana, diaEMes, maiuscula, nomeMes, ocorrencias, partes, rotuloDia, somarDias, tocaDia, type DiaChave } from '../lib/tempo'
import type { Evento } from '../lib/tipos'

interface Props {
  hoje: DiaChave
  selecionado: DiaChave
  setSelecionado: (d: DiaChave) => void
  eventos: Evento[]
  pessoas: Pessoas
  meuId: string
  onAbrir: (oc: Oc) => void
  onNovo: (d: DiaChave) => void
}

function primeiroDoMes(d: DiaChave): DiaChave {
  return d.slice(0, 8) + '01'
}

function mudarMes(d: DiaChave, n: number): DiaChave {
  const { ano, mes } = partes(d)
  const t = ano * 12 + (mes - 1) + n
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}-01`
}

export function Mes({ hoje, selecionado, setSelecionado, eventos, pessoas, meuId, onAbrir, onNovo }: Props) {
  const vistos = useVistos()
  const [mes, setMes] = useState(() => primeiroDoMes(selecionado))
  const inicio = somarDias(mes, -diaDaSemana(mes))
  const ultimo = somarDias(mudarMes(mes, 1), -1)
  const semanas = Math.ceil((diferenca(inicio, ultimo) + 1) / 7)
  const fim = somarDias(inicio, semanas * 7 - 1)

  const ocs = useMemo(() => ocorrencias(eventos, inicio, fim), [eventos, inicio, fim])
  const marcas = useMemo(() => marcasPorDia(ocs, inicio, fim), [ocs, inicio, fim])
  const doDia = ocs.filter((o) => tocaDia(o, selecionado))
  const dias = Array.from({ length: semanas * 7 }, (_, i) => somarDias(inicio, i))
  const { ano } = partes(mes)
  const nomes = [pessoas.porSlot(1)?.display_name ?? 'Pessoa 1', pessoas.porSlot(2)?.display_name ?? 'Pessoa 2']

  function irPara(n: number) {
    const novo = mudarMes(mes, n)
    setMes(novo)
    setSelecionado(primeiroDoMes(hoje) === novo ? hoje : novo)
  }

  return (
    <>
      <Casca>
        <div className="flex items-center justify-between pt-2">
          <h1 className="text-[26px] leading-none font-extrabold">
            {maiuscula(nomeMes(mes))}
            {ano !== partes(hoje).ano && <span className="font-semibold opacity-70"> {ano}</span>}
          </h1>
          <div className="flex items-center gap-1">
            <SinalSincronia />
            <button type="button" onClick={() => irPara(-1)} className="grid h-11 w-11 place-items-center rounded-full active:bg-garrafa-2" aria-label="Mês anterior">
              <ChevronLeft size={24} />
            </button>
            <button type="button" onClick={() => irPara(1)} className="-mr-2 grid h-11 w-11 place-items-center rounded-full active:bg-garrafa-2" aria-label="Próximo mês">
              <ChevronRight size={24} />
            </button>
          </div>
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] font-semibold" aria-label="Legenda">
          <Legenda cor="var(--p1)" forma="cantos-a" texto={nomes[0]} />
          <Legenda cor="var(--p2)" forma="cantos-b" texto={nomes[1]} />
          <Legenda cor="var(--nos)" forma="losango" texto="Nós dois" />
        </ul>
      </Casca>

      <div className="px-4 pt-3">
        <div className="grid grid-cols-7 gap-0.5 pb-1.5 text-center text-[11px] font-bold text-tinta-2" aria-hidden="true">
          {LETRAS_SEMANA.map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-0.5" role="group" aria-label={`Dias de ${nomeMes(mes)}`}>
          {dias.map((d) => {
            const m = marcas.get(d)!
            return (
              <Ladrilho
                key={d}
                numero={partes(d).dia}
                marcas={m}
                sobre="chao"
                hoje={d === hoje}
                selecionado={d === selecionado}
                foraDoMes={d.slice(0, 7) !== mes.slice(0, 7)}
                onClick={() => setSelecionado(d)}
                aria-pressed={d === selecionado}
                aria-label={`${diaEMes(d)}: ${m.total ? `${m.total} compromissos` : 'livre'}`}
              />
            )
          })}
        </div>
      </div>

      <main className="px-4 pt-5 pb-6" aria-live="polite">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-[14px] font-bold">
            {rotuloDia(selecionado, hoje)}
            {selecionado >= hoje && selecionado <= somarDias(hoje, 6) && <span className="font-medium text-tinta-2"> · {diaEMes(selecionado)}</span>}
          </h2>
          <button
            type="button"
            onClick={() => onNovo(selecionado)}
            className="-mr-2 flex h-10 items-center gap-1 rounded-full px-3 text-[14px] font-bold text-ativo active:bg-placa"
          >
            <Plus size={18} aria-hidden="true" /> Marcar
          </button>
        </div>
        {doDia.length ? (
          <ul className="flex flex-col gap-2">
            {doDia.map((o) => (
              <li key={`${o.evento.id}:${o.dia}`}>
                <CartaoEvento oc={o} dia={selecionado} pessoas={pessoas} meuId={meuId} vistos={vistos} onAbrir={onAbrir} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[10px] border border-dashed border-rejunte p-4 text-[15px] text-tinta-2">Nenhum compromisso. Os dois estão livres.</p>
        )}
      </main>
    </>
  )
}

function diferenca(a: DiaChave, b: DiaChave) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)
}

function Legenda({ cor, forma, texto }: { cor: string; forma: 'cantos-a' | 'cantos-b' | 'losango'; texto: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className="rounded-[2px]">
        <rect width="16" height="16" fill="var(--garrafa-2)" />
        {forma === 'cantos-a' && <path d="M0 0H7A7 7 0 0 1 0 7ZM16 16H9A7 7 0 0 1 16 9Z" fill={cor} />}
        {forma === 'cantos-b' && <path d="M16 0V7A7 7 0 0 1 9 0ZM0 16V9A7 7 0 0 1 7 16Z" fill={cor} />}
        {forma === 'losango' && <path d="M8 2L14 8L8 14L2 8Z" fill={cor} />}
      </svg>
      {texto}
    </li>
  )
}
