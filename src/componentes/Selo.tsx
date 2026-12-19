import type { Slot } from '../lib/tipos'

const COR: Record<string, string> = {
  1: 'bg-p1 text-white',
  2: 'bg-p2 text-white',
  nos: 'bg-nos text-nos-tinta',
}

/** Marca de quem é: inicial sobre o pigmento da pessoa. A cor nunca é o único sinal. */
export function Selo({ slot, nome, tamanho = 28 }: { slot: Slot | null; nome: string; tamanho?: number }) {
  const texto = slot === null ? '' : nome.trim().charAt(0).toUpperCase()
  return (
    <span
      className={`condensado grid shrink-0 place-items-center rounded-[4px] font-extrabold ${COR[slot ?? 'nos']}`}
      style={{ width: tamanho, height: tamanho, fontSize: tamanho * 0.45 }}
      title={nome}
    >
      {slot === null ? (
        <svg viewBox="0 0 20 20" width={tamanho * 0.55} height={tamanho * 0.55} aria-hidden="true">
          <path d="M10 1L19 10L10 19L1 10Z" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <path d="M10 6L14 10L10 14L6 10Z" fill="currentColor" />
        </svg>
      ) : (
        texto
      )}
      <span className="sr-only">{nome}</span>
    </span>
  )
}
