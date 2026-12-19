// Link iCal secreto: o Google Agenda (ou Apple/Outlook) assina este endereço e mostra os eventos do Nós.
// GET /functions/v1/agenda-ics?t=<token>
import { createClient } from "npm:@supabase/supabase-js@2";
import { chaveDoDia, somarDias } from "../_shared/tempo.ts";

const FREQ: Record<string, string> = { daily: "DAILY", weekly: "WEEKLY", monthly: "MONTHLY", yearly: "YEARLY" };

function esc(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

// Linhas de no máximo 75 bytes (RFC 5545), continuação começa com espaço
function dobrar(linha: string) {
  const bytes = new TextEncoder().encode(linha);
  if (bytes.length <= 75) return linha;
  const partes: string[] = [];
  let atual = "";
  let tam = 0;
  for (const ch of linha) {
    const n = new TextEncoder().encode(ch).length;
    if (tam + n > (partes.length ? 74 : 75)) {
      partes.push(atual);
      atual = "";
      tam = 0;
    }
    atual += ch;
    tam += n;
  }
  partes.push(atual);
  return partes.join("\r\n ");
}

const utc = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const data = (dia: string) => dia.replace(/-/g, "");

Deno.serve(async (req) => {
  const token = new URL(req.url).searchParams.get("t") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(token)) return new Response("not found", { status: 404 });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data: integ } = await db.from("integracoes").select("user_id").eq("ics_token", token).maybeSingle();
  if (!integ) return new Response("not found", { status: 404 });
  const { data: eu } = await db.from("members").select("household_id").eq("user_id", integ.user_id).maybeSingle();
  if (!eu) return new Response("not found", { status: 404 });

  const [{ data: membros }, { data: eventos }] = await Promise.all([
    db.from("members").select("slot, display_name").eq("household_id", eu.household_id),
    db.from("events").select("*").eq("household_id", eu.household_id).eq("deleted", false),
  ]);
  const nome = (s: number | null) => (s === null ? "Nós dois" : membros?.find((m) => m.slot === s)?.display_name ?? "");

  const agora = utc(new Date().toISOString());
  const l: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nos//Agenda do casal//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Nós",
    "X-WR-TIMEZONE:America/Sao_Paulo",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];
  for (const e of eventos ?? []) {
    l.push("BEGIN:VEVENT", `UID:${e.id}@nos-agenda`, `DTSTAMP:${agora}`, `LAST-MODIFIED:${utc(e.updated_at)}`);
    if (e.all_day) {
      const ini = chaveDoDia(new Date(e.starts_at));
      const fim = e.ends_at ? chaveDoDia(new Date(e.ends_at)) : somarDias(ini, 1);
      l.push(`DTSTART;VALUE=DATE:${data(ini)}`, `DTEND;VALUE=DATE:${data(fim > ini ? fim : somarDias(ini, 1))}`);
    } else {
      l.push(`DTSTART:${utc(e.starts_at)}`, `DTEND:${utc(e.ends_at ?? e.starts_at)}`);
    }
    const quem = nome(e.owner);
    l.push(`SUMMARY:${esc(e.owner === null ? e.title : `${e.title} (${quem})`)}`);
    l.push(`DESCRIPTION:${esc([`De: ${quem}`, e.notes].filter(Boolean).join("\n"))}`);
    if (e.location) l.push(`LOCATION:${esc(e.location)}`);
    if (e.repeat !== "none") {
      // UNTIL inclusivo até o fim do dia em Brasília
      const ate = e.repeat_until ? `;UNTIL=${data(somarDias(e.repeat_until, 1))}T025959Z` : "";
      l.push(`RRULE:FREQ=${FREQ[e.repeat]}${ate}`);
      for (const x of e.exdates ?? []) {
        if (e.all_day) l.push(`EXDATE;VALUE=DATE:${data(x)}`);
        else {
          const offset = new Date(e.starts_at).getTime() - new Date(`${chaveDoDia(new Date(e.starts_at))}T03:00:00Z`).getTime();
          l.push(`EXDATE:${utc(new Date(new Date(`${x}T03:00:00Z`).getTime() + offset).toISOString())}`);
        }
      }
    }
    l.push("END:VEVENT");
  }
  l.push("END:VCALENDAR");

  return new Response(l.map(dobrar).join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="nos.ics"',
      "Cache-Control": "private, max-age=300",
    },
  });
});
