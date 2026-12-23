import type { Evento } from './tipos'

/** Compara sem ligar para acento, maiúscula ou espaço sobrando. */
function simples(s: string) {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

/**
 * Eventos já criados no app cujo nome combina com o que está sendo digitado.
 * Um por nome (o mexido por último); os que começam com o texto vêm primeiro.
 */
export function sugerirEventos(eventos: Evento[], texto: string, max = 5): Evento[] {
  const busca = simples(texto)
  if (!busca) return []
  const porNome = new Map<string, Evento>()
  for (const e of eventos) {
    if (e.externo || e.deleted) continue
    const nome = simples(e.title)
    if (!` ${nome}`.includes(` ${busca}`)) continue
    const atual = porNome.get(nome)
    if (!atual || (e.updated_at ?? '') > (atual.updated_at ?? '')) porNome.set(nome, e)
  }
  return [...porNome]
    .sort(
      ([a, x], [b, y]) =>
        Number(b.startsWith(busca)) - Number(a.startsWith(busca)) || (y.updated_at ?? '').localeCompare(x.updated_at ?? ''),
    )
    .slice(0, max)
    .map(([, e]) => e)
}
