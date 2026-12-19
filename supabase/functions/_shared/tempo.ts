// Calendário e recorrência, compartilhado entre o app (Vite) e a Edge Function (Deno).
// Sem dependências. Toda a agenda vive no horário de Brasília (UTC-3, sem horário de verão desde 2019).

export const FUSO_MIN = -180;
const MIN = 60_000;
const DIA = 86_400_000;

export type Repeticao = "none" | "daily" | "weekly" | "monthly" | "yearly";

/** Dia no formato AAAA-MM-DD, sempre no horário de Brasília. */
export type DiaChave = string;

export interface EventoBase {
  id: string;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  repeat: Repeticao;
  repeat_until: string | null;
  exdates: string[];
}

export interface Ocorrencia<E extends EventoBase = EventoBase> {
  evento: E;
  inicio: Date;
  fim: Date;
  /** Dia em que esta ocorrência começa. */
  dia: DiaChave;
}

/** Converte um instante para "parede" (campos UTC representam a hora de Brasília). */
function parede(d: Date): Date {
  return new Date(d.getTime() + FUSO_MIN * MIN);
}

export function chaveDoDia(d: Date): DiaChave {
  return parede(d).toISOString().slice(0, 10);
}

export function hoje(agora = new Date()): DiaChave {
  return chaveDoDia(agora);
}

/** Meia-noite de Brasília do dia, como instante real. */
export function inicioDoDia(dia: DiaChave): Date {
  return new Date(Date.parse(dia + "T00:00:00Z") - FUSO_MIN * MIN);
}

export function somarDias(dia: DiaChave, n: number): DiaChave {
  return new Date(Date.parse(dia + "T00:00:00Z") + n * DIA).toISOString().slice(0, 10);
}

export function diferencaDias(a: DiaChave, b: DiaChave): number {
  return Math.round((Date.parse(a + "T00:00:00Z") - Date.parse(b + "T00:00:00Z")) / DIA);
}

/** 0 = domingo. */
export function diaDaSemana(dia: DiaChave): number {
  return new Date(dia + "T00:00:00Z").getUTCDay();
}

export function partes(dia: DiaChave): { ano: number; mes: number; dia: number } {
  const [a, m, d] = dia.split("-").map(Number);
  return { ano: a, mes: m, dia: d };
}

/** Minutos desde a meia-noite (horário de Brasília). */
export function minutosDoDia(d: Date): number {
  const p = parede(d);
  return p.getUTCHours() * 60 + p.getUTCMinutes();
}

/** Monta um instante a partir de dia + "HH:MM" no horário de Brasília. */
export function instante(dia: DiaChave, hhmm = "00:00"): Date {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(inicioDoDia(dia).getTime() + (h * 60 + m) * MIN);
}

export function hhmm(d: Date): string {
  const t = minutosDoDia(d);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

function bate(regra: Repeticao, base: DiaChave, dia: DiaChave): boolean {
  const n = diferencaDias(dia, base);
  if (n < 0) return false;
  if (regra === "none") return n === 0;
  if (regra === "daily") return true;
  if (regra === "weekly") return n % 7 === 0;
  const pb = partes(base);
  const pd = partes(dia);
  if (regra === "monthly") return pd.dia === pb.dia;
  return pd.dia === pb.dia && pd.mes === pb.mes; // yearly; 29/02 só em ano bissexto
}

/**
 * Ocorrências que tocam o intervalo de dias [de, ate] (inclusive).
 * Eventos de vários dias aparecem se qualquer parte deles cair no intervalo.
 */
export function ocorrencias<E extends EventoBase>(eventos: E[], de: DiaChave, ate: DiaChave): Ocorrencia<E>[] {
  const fora: Ocorrencia<E>[] = [];
  const limiteFim = inicioDoDia(somarDias(ate, 1)).getTime();
  const limiteIni = inicioDoDia(de).getTime();
  for (const ev of eventos) {
    const ini = new Date(ev.starts_at);
    const fim = ev.ends_at ? new Date(ev.ends_at) : ini;
    const duracao = Math.max(0, fim.getTime() - ini.getTime());
    const base = chaveDoDia(ini);
    const extra = Math.ceil(duracao / DIA); // quantos dias antes do intervalo ainda podem invadir
    const offset = ini.getTime() - inicioDoDia(base).getTime();
    const exc = new Set(ev.exdates ?? []);
    const primeiro = somarDias(de, -extra);
    const total = diferencaDias(ate, primeiro);
    for (let i = 0; i <= total; i++) {
      const dia = somarDias(primeiro, i);
      if (!bate(ev.repeat, base, dia)) continue;
      if (ev.repeat_until && dia > ev.repeat_until) break;
      if (exc.has(dia)) continue;
      const oi = new Date(inicioDoDia(dia).getTime() + offset);
      const of = new Date(oi.getTime() + duracao);
      const toca = oi.getTime() < limiteFim && Math.max(of.getTime(), oi.getTime() + 1) > limiteIni;
      if (toca) fora.push({ evento: ev, inicio: oi, fim: of, dia });
      if (ev.repeat === "none") break;
    }
  }
  fora.sort((a, b) => {
    if (a.evento.all_day !== b.evento.all_day) return a.evento.all_day ? -1 : 1;
    return a.inicio.getTime() - b.inicio.getTime();
  });
  return fora;
}

/** A ocorrência toca este dia? (para eventos de vários dias) */
export function tocaDia(o: Ocorrencia, dia: DiaChave): boolean {
  const ini = inicioDoDia(dia).getTime();
  const fim = inicioDoDia(somarDias(dia, 1)).getTime();
  return o.inicio.getTime() < fim && Math.max(o.fim.getTime(), o.inicio.getTime() + 1) > ini;
}
