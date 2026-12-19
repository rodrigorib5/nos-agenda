import { CalendarHeart } from 'lucide-react'
import { useMemo } from 'react'
import { CartaoEvento } from '../componentes/CartaoEvento'
import { Casca, SinalSincronia } from '../componentes/Casca'
import { Ladrilho } from '../componentes/Ladrilho'
import { marcasPorDia, useVistos, type Oc } from '../lib/agenda'
import type { Pessoas } from '../lib/ganchos'
import {
  LETRAS_SEMANA,
  diaDaSemana,
  maiuscula,
  nomeMes,
  nomeSemana,
  ocorrencias,
  partes,
  rotuloDia,
  somarDias,
  tocaDia,
  diaEMes,
  type DiaChave,
} from '../lib/tempo'
import type { Evento } from '../lib/tipos'

interface Props {
  hoje: DiaChave
  foco: DiaChave
  setFoco: (d: DiaChave) => void
  eventos: Evento[]
  pessoas: Pessoas
  meuId: string
  onAbrir: (oc: Oc) => void
  onNovo: (d: DiaChave) => void
}

const DIAS_A_FRENTE = 45

export function Agenda({ hoje, foco, setFoco, eventos, pessoas, meuId, onAbrir, onNovo }: Props) {
  const vistos = useVistos()
  const inicioSemana = somarDias(hoje, -diaDaSemana(hoje))
  const fimFaixa = somarDias(inicioSemana, 13)
  const fimLista = somarDias(foco, DIAS_A_FRENTE)

  const ocs = useMemo(
    () => ocorrencias(eventos, foco < inicioSemana ? foco : inicioSemana, fimLista > fimFaixa ? fimLista : fimFaixa),
    [eventos, foco, inicioSemana, fimLista, fimFaixa],
  )
  const marcas = useMemo(() => marcasPorDia(ocs, inicioSemana, fimFaixa), [ocs, inicioSemana, fimFaixa])

  const secoes = useMemo(() => {
    const s: { dia: DiaChave; itens: Oc[] }[] = []
    for (let d = foco; d <= fimLista; d = somarDias(d, 1)) {
      const itens = ocs.filter((o) => tocaDia(o, d))
      if (itens.length || d === foco || d === hoje) s.push({ dia: d, itens })
    }
    return s
  }, [ocs, foco, fimLista, hoje])

  const faixa = Array.from({ length: 14 }, (_, i) => somarDias(inicioSemana, i))
  const doHoje = marcas.get(hoje)
  const resumo = doHoje?.total ? `${doHoje.total} ${doHoje.total === 1 ? 'compromisso' : 'compromissos'}` : 'Dia livre'

  return (
    <>
      <Casca>
        <div className="flex items-start justify-between pt-2">
          <div className="flex items-end gap-3">
            <span className="condensado text-[76px] leading-[0.82] font-extrabold tracking-[-0.03em]">{partes(hoje).dia}</span>
            <span className="pb-0.5 text-[15px] leading-tight font-semibold">
              {maiuscula(nomeSemana(hoje))}
              <br />
              <span className="font-medium opacity-80">
                {maiuscula(nomeMes(hoje))} · {resumo}
              </span>
            </span>
          </div>
          <SinalSincronia />
        </div>
        <div className="mt-5 grid grid-cols-7 gap-0.5 text-center text-[11px] font-semibold opacity-70" aria-hidden="true">
          {LETRAS_SEMANA.map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
        <div className="mt-1.5 grid grid-cols-7 gap-0.5" role="group" aria-label="Esta semana e a próxima">
          {faixa.map((d) => {
            const m = marcas.get(d)!
            return (
              <Ladrilho
                key={d}
                numero={partes(d).dia}
                marcas={m}
                sobre="casca"
                hoje={d === hoje}
                selecionado={d === foco && d !== hoje}
                apagado={d < hoje}
                onClick={() => setFoco(d === foco ? hoje : d)}
                aria-pressed={d === foco}
                aria-label={`${rotuloDia(d, hoje)}, ${diaEMes(d)}: ${m.total ? `${m.total} compromissos` : 'livre'}`}
              />
            )
          })}
        </div>
      </Casca>

      <main className="px-4 pt-4 pb-6">
        {foco !== hoje && (
          <button
            type="button"
            onClick={() => setFoco(hoje)}
            className="mb-3 h-9 rounded-full border border-rejunte bg-placa px-4 text-[14px] font-semibold active:bg-chao"
          >
            Voltar para hoje
          </button>
        )}
        {secoes.map(({ dia, itens }) => (
          <section key={dia} className="mb-6" aria-labelledby={`d-${dia}`}>
            <h2 id={`d-${dia}`} className="mb-2.5 flex items-baseline justify-between text-[14px] font-bold">
              <span>{rotuloDia(dia, hoje)}</span>
              {dia >= hoje && dia <= somarDias(hoje, 6) && (
                <span className="text-[13px] font-medium text-tinta-2">{diaEMes(dia)}</span>
              )}
            </h2>
            {itens.length ? (
              <ul className="flex flex-col gap-2">
                {itens.map((o) => (
                  <li key={`${o.evento.id}:${o.dia}`}>
                    <CartaoEvento oc={o} dia={dia} pessoas={pessoas} meuId={meuId} vistos={vistos} onAbrir={onAbrir} />
                  </li>
                ))}
              </ul>
            ) : (
              <button
                type="button"
                onClick={() => onNovo(dia)}
                className="flex w-full items-center gap-3 rounded-[10px] border border-dashed border-rejunte p-4 text-left active:bg-placa"
              >
                <CalendarHeart size={22} className="shrink-0 text-ativo" aria-hidden="true" />
                <span>
                  <span className="block text-[15px] font-semibold">Dia livre para os dois</span>
                  <span className="block text-[13px] text-tinta-2">Toque para marcar algo</span>
                </span>
              </button>
            )}
          </section>
        ))}
        <p className="py-4 text-center text-[13px] text-tinta-2">Mostrando até {diaEMes(fimLista)}. Para ver mais longe, use a aba Mês.</p>
      </main>
    </>
  )
}
