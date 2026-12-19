import { CalendarSync, MapPin } from 'lucide-react'
import type { Oc } from '../lib/agenda'
import type { Pessoas } from '../lib/ganchos'
import { hhmm, rotuloDia, type DiaChave } from '../lib/tempo'
import { Folha } from './Folha'
import { Selo } from './Selo'

/** Evento vindo do Google: só leitura, com o caminho para editar. */
export function DetalheExterno({ oc, hoje, pessoas, onFechar }: { oc: Oc | null; hoje: DiaChave; pessoas: Pessoas; onFechar: () => void }) {
  const ev = oc?.evento
  const nome = ev ? pessoas.nome(ev.owner) : ''
  return (
    <Folha aberta={!!oc} titulo="Da agenda Google" onFechar={onFechar}>
      {ev && oc && (
        <div className="flex flex-col gap-4 pt-2 pb-4">
          <div className="flex items-start gap-3">
            <Selo slot={ev.owner} nome={nome} tamanho={36} />
            <div className="min-w-0">
              <p className="text-[20px] leading-tight font-bold">{ev.title}</p>
              <p className="mt-1 text-[15px] text-tinta-2">
                {rotuloDia(oc.dia, hoje)} · {ev.all_day ? 'dia todo' : `${hhmm(oc.inicio)} às ${hhmm(oc.fim)}`}
              </p>
            </div>
          </div>
          {ev.location && (
            <p className="flex items-center gap-2 text-[15px]">
              <MapPin size={16} aria-hidden="true" className="shrink-0 text-tinta-2" /> {ev.location}
            </p>
          )}
          <p className="flex gap-2 rounded-[10px] border border-rejunte bg-placa p-3 text-[14px] text-tinta-2">
            <CalendarSync size={18} aria-hidden="true" className="shrink-0 text-ativo" />
            Este evento vem da agenda Google de {nome}. Para mudar ou apagar, use o Google Agenda; o Nós atualiza sozinho em até 15 minutos.
          </p>
        </div>
      )}
    </Folha>
  )
}
