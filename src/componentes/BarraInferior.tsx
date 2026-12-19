import { CalendarDays, Grid2x2, ListChecks, Plus, Users } from 'lucide-react'

export type Aba = 'agenda' | 'mes' | 'listas' | 'nos'

const ABAS: { id: Aba; nome: string; Icone: typeof CalendarDays }[] = [
  { id: 'agenda', nome: 'Agenda', Icone: CalendarDays },
  { id: 'mes', nome: 'Mês', Icone: Grid2x2 },
  { id: 'listas', nome: 'Listas', Icone: ListChecks },
  { id: 'nos', nome: 'Nós', Icone: Users },
]

export function BarraInferior({ aba, setAba, onMais, rotuloMais }: { aba: Aba; setAba: (a: Aba) => void; onMais: () => void; rotuloMais: string }) {
  const item = (a: (typeof ABAS)[number]) => {
    const ativo = aba === a.id
    return (
      <button
        key={a.id}
        type="button"
        onClick={() => setAba(a.id)}
        aria-current={ativo ? 'page' : undefined}
        className={`flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors duration-150 ${
          ativo ? 'text-ativo' : 'text-tinta-2'
        }`}
      >
        <a.Icone size={23} strokeWidth={ativo ? 2.4 : 1.9} aria-hidden="true" />
        {a.nome}
      </button>
    )
  }
  return (
    <nav className="pb-seguro fixed inset-x-0 bottom-0 z-20 border-t border-rejunte bg-placa/95 backdrop-blur-md" aria-label="Principal">
      <div className="mx-auto grid max-w-[560px] grid-cols-[1fr_1fr_76px_1fr_1fr] items-center px-1">
        {item(ABAS[0])}
        {item(ABAS[1])}
        <button
          type="button"
          onClick={onMais}
          className="mx-auto -mt-6 grid h-[58px] w-[58px] place-items-center rounded-[14px] bg-acao text-garrafa-tinta shadow-[0_6px_16px_-4px_rgb(31_77_63/0.55)] transition-transform duration-150 ease-saida active:scale-92"
          aria-label={rotuloMais}
        >
          <Plus size={30} strokeWidth={2.4} />
        </button>
        {item(ABAS[2])}
        {item(ABAS[3])}
      </div>
    </nav>
  )
}
