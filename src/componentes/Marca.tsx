/** A marca do Nós: um ladrilho com as duas pessoas e o losango do casal. */
export function Marca({ tamanho = 56 }: { tamanho?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={tamanho} height={tamanho} aria-hidden="true" className="rounded-[6px]">
      <rect width="40" height="40" fill="var(--garrafa-2)" />
      <path d="M0 0H17A17 17 0 0 1 0 17ZM40 40H23A17 17 0 0 1 40 23Z" fill="#3e6a8a" />
      <path d="M40 0V17A17 17 0 0 1 23 0ZM0 40V23A17 17 0 0 1 17 40Z" fill="#b5462f" />
      <path d="M20 4L36 20L20 36L4 20Z" fill="#d9a441" />
      <circle cx="20" cy="20" r="7" fill="var(--garrafa)" />
    </svg>
  )
}
