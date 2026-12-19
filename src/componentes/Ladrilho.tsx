import type { ButtonHTMLAttributes } from 'react'

export interface Marcas {
  p1: boolean
  p2: boolean
  nos: boolean
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  numero: number
  marcas: Marcas
  sobre: 'casca' | 'chao'
  hoje?: boolean
  selecionado?: boolean
  apagado?: boolean
  foraDoMes?: boolean
}

/**
 * Um ladrilho hidráulico que mostra de quem é o dia:
 * quartos de círculo nos cantos ↖↘ = pessoa 1, ↗↙ = pessoa 2, losango central = os dois.
 */
export function Ladrilho({ numero, marcas, sobre, hoje, selecionado, apagado, foraDoMes, className = '', ...resto }: Props) {
  const casca = sobre === 'casca'
  const base = casca ? 'var(--garrafa-2)' : 'var(--placa)'
  const miolo = casca ? 'var(--garrafa)' : 'var(--chao)'
  const r = 17
  return (
    <button
      type="button"
      {...resto}
      className={[
        'relative aspect-square w-full rounded-[4px] transition-[opacity,scale,outline-color] duration-200 ease-saida active:scale-95',
        apagado ? 'opacity-35' : 'opacity-100',
        foraDoMes ? 'opacity-40' : '',
        selecionado
          ? casca
            ? 'outline-[2.5px] outline-offset-2 outline-garrafa-tinta outline'
            : 'outline-[2.5px] outline-offset-2 outline-tinta outline'
          : hoje
            ? casca
              ? 'outline-2 outline-offset-2 outline-garrafa-tinta/60 outline'
              : 'outline-2 outline-offset-2 outline-garrafa outline'
            : '',
        casca ? '' : 'ring-1 ring-inset ring-rejunte',
        className,
      ].join(' ')}
    >
      <svg viewBox="0 0 40 40" className="absolute inset-0 h-full w-full overflow-hidden rounded-[4px]" aria-hidden="true">
        <rect width="40" height="40" fill={base} />
        {marcas.p1 && (
          <g fill="var(--p1)">
            <path d={`M0 0H${r}A${r} ${r} 0 0 1 0 ${r}Z`} />
            <path d={`M40 40H${40 - r}A${r} ${r} 0 0 1 40 ${40 - r}Z`} />
          </g>
        )}
        {marcas.p2 && (
          <g fill="var(--p2)">
            <path d={`M40 0V${r}A${r} ${r} 0 0 1 ${40 - r} 0Z`} />
            <path d={`M0 40V${40 - r}A${r} ${r} 0 0 1 ${r} 40Z`} />
          </g>
        )}
        {marcas.nos && <path d="M20 4L36 20L20 36L4 20Z" fill="var(--nos)" />}
        <circle cx="20" cy="20" r="11" fill={miolo} />
      </svg>
      <span
        className={[
          'condensado relative grid h-full place-items-center text-[13px] font-bold leading-none',
          casca ? 'text-garrafa-tinta' : 'text-tinta',
        ].join(' ')}
        aria-hidden="true"
      >
        {numero}
      </span>
    </button>
  )
}
