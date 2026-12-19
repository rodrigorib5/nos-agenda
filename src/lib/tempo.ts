export * from '../../supabase/functions/_shared/tempo'
import { diferencaDias, inicioDoDia, type DiaChave } from '../../supabase/functions/_shared/tempo'

const TZ = 'America/Sao_Paulo'
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, ...o })
const fSemana = fmt({ weekday: 'long' })
const fSemanaCurta = fmt({ weekday: 'short' })
const fMes = fmt({ month: 'long' })
const fDiaMes = fmt({ day: 'numeric', month: 'long' })

// meio-dia evita qualquer borda de fuso ao formatar
const meioDia = (d: DiaChave) => new Date(inicioDoDia(d).getTime() + 12 * 3_600_000)

export const nomeSemana = (d: DiaChave) => fSemana.format(meioDia(d))
export const nomeSemanaCurto = (d: DiaChave) => fSemanaCurta.format(meioDia(d)).replace('.', '')
export const nomeMes = (d: DiaChave) => fMes.format(meioDia(d))
export const diaEMes = (d: DiaChave) => fDiaMes.format(meioDia(d))
export const LETRAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

/** "Hoje", "Amanhã", "Ontem", "Sexta", ou "terça, 3 de março" */
export function rotuloDia(d: DiaChave, hoje: DiaChave): string {
  const n = diferencaDias(d, hoje)
  if (n === 0) return 'Hoje'
  if (n === 1) return 'Amanhã'
  if (n === -1) return 'Ontem'
  const s = nomeSemana(d)
  const sem = s.charAt(0).toUpperCase() + s.slice(1)
  if (n > 1 && n < 7) return sem
  return `${sem}, ${diaEMes(d)}`
}

export function maiuscula(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
