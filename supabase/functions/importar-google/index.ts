// Busca o "endereço secreto no formato iCal" da agenda Google de cada pessoa e grava as
// ocorrências (já expandidas) em external_events. Chamada a cada 15 min pelo pg_cron
// (cabeçalho x-cron-secret) ou pelo app logo após a pessoa salvar o link (JWT do usuário).
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import ICAL from "npm:ical.js@2.2.1";
import { hoje, instante, somarDias } from "../_shared/tempo.ts";

const MAX_BYTES = 5_000_000;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Integracao {
  user_id: string;
  google_url: string;
  mostrar_titulos: boolean;
}

interface Linha {
  id: string;
  household_id: string;
  user_id: string;
  owner: number;
  title: string;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  location: string | null;
}

async function baixar(url: string): Promise<string> {
  const u = new URL(url.replace(/^webcal:/i, "https:"));
  if (u.protocol !== "https:") throw new Error("O endereço precisa começar com https://");
  const r = await fetch(u, { signal: AbortSignal.timeout(20_000), headers: { Accept: "text/calendar" } });
  if (r.status === 404 || r.status === 403) throw new Error("O Google não reconheceu este endereço. Copie de novo o endereço secreto.");
  if (!r.ok) throw new Error(`O Google respondeu com erro ${r.status}.`);
  const texto = await r.text();
  if (texto.length > MAX_BYTES) throw new Error("Agenda grande demais para importar.");
  if (!texto.includes("BEGIN:VCALENDAR")) throw new Error("Esse endereço não é de uma agenda iCal.");
  return texto;
}

function expandir(texto: string, base: Omit<Linha, "id" | "title" | "starts_at" | "ends_at" | "all_day" | "location">, mostrarTitulos: boolean): Linha[] {
  const cal = new ICAL.Component(ICAL.parse(texto));
  for (const tz of cal.getAllSubcomponents("vtimezone")) ICAL.TimezoneService.register(tz);

  const d0 = hoje();
  const de = instante(somarDias(d0, -30)).getTime();
  const ate = instante(somarDias(d0, 365)).getTime();

  const vevents = cal.getAllSubcomponents("vevent").map((v: unknown) => new ICAL.Event(v));
  const mestres = new Map<string, InstanceType<typeof ICAL.Event>>();
  const excecoes: InstanceType<typeof ICAL.Event>[] = [];
  for (const e of vevents) {
    if (e.isRecurrenceException()) excecoes.push(e);
    else mestres.set(e.uid, e);
  }
  for (const x of excecoes) mestres.get(x.uid)?.relateException(x);

  // horários sem fuso ("flutuantes") são tratados como horário de Brasília
  const paraData = (t: InstanceType<typeof ICAL.Time>) => {
    const d = t.toJSDate();
    return t.zone === ICAL.Timezone.localTimezone ? new Date(d.getTime() + 3 * 3_600_000 + d.getTimezoneOffset() * 60_000) : d;
  };

  const fora: Linha[] = [];
  const add = (uid: string, ev: InstanceType<typeof ICAL.Event>, ini: InstanceType<typeof ICAL.Time>, fim: InstanceType<typeof ICAL.Time> | null) => {
    if (ev.component.getFirstPropertyValue("status") === "CANCELLED") return;
    const diaTodo = ini.isDate;
    let s: Date, e: Date;
    if (diaTodo) {
      const di = `${ini.year}-${String(ini.month).padStart(2, "0")}-${String(ini.day).padStart(2, "0")}`;
      const df = fim ? `${fim.year}-${String(fim.month).padStart(2, "0")}-${String(fim.day).padStart(2, "0")}` : somarDias(di, 1);
      s = instante(di);
      e = instante(df > di ? df : somarDias(di, 1));
    } else {
      s = paraData(ini);
      e = fim ? paraData(fim) : new Date(s.getTime() + 3_600_000);
    }
    if (e.getTime() < de || s.getTime() > ate) return;
    fora.push({
      ...base,
      id: `${base.user_id}:${uid}:${s.toISOString()}`,
      title: mostrarTitulos ? (ev.summary?.trim() || "(sem título)").slice(0, 200) : "Ocupado",
      starts_at: s.toISOString(),
      ends_at: e.toISOString(),
      all_day: diaTodo,
      location: mostrarTitulos ? (ev.location?.trim() || null) : null,
    });
  };

  for (const [uid, ev] of mestres) {
    if (!ev.isRecurring()) {
      add(uid, ev, ev.startDate, ev.endDate);
      continue;
    }
    const it = ev.iterator();
    for (let n = 0, t = it.next(); t && n < 5000; t = it.next(), n++) {
      const det = ev.getOccurrenceDetails(t);
      const s = paraData(det.startDate).getTime();
      if (s > ate) break;
      add(uid, det.item, det.startDate, det.endDate);
    }
  }
  // ids únicos (Google às vezes repete a mesma ocorrência)
  return [...new Map(fora.map((l) => [l.id, l])).values()];
}

async function importar(db: SupabaseClient, i: Integracao) {
  try {
    const { data: m } = await db.from("members").select("household_id, slot").eq("user_id", i.user_id).maybeSingle();
    if (!m) throw new Error("Pessoa sem agenda.");
    const linhas = expandir(await baixar(i.google_url), { household_id: m.household_id, user_id: i.user_id, owner: m.slot }, i.mostrar_titulos);
    const { error: e1 } = await db.from("external_events").delete().eq("user_id", i.user_id);
    if (e1) throw e1;
    for (let k = 0; k < linhas.length; k += 500) {
      const { error } = await db.from("external_events").insert(linhas.slice(k, k + 500));
      if (error) throw error;
    }
    await db.from("integracoes").update({ importado_em: new Date().toISOString(), importados: linhas.length, erro: null }).eq("user_id", i.user_id);
    return { ok: true, importados: linhas.length };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await db.from("integracoes").update({ erro: msg.slice(0, 300), importado_em: new Date().toISOString() }).eq("user_id", i.user_id);
    return { ok: false, erro: msg };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  // 1) cron: todo mundo
  if (req.headers.get("x-cron-secret") && req.headers.get("x-cron-secret") === Deno.env.get("CRON_SECRET")) {
    const { data } = await db.from("integracoes").select("user_id, google_url, mostrar_titulos").not("google_url", "is", null);
    const res = [];
    for (const i of (data ?? []) as Integracao[]) res.push(await importar(db, i));
    return Response.json({ pessoas: res.length });
  }

  // 2) usuário logado: só a própria agenda (remove tudo se o link foi apagado)
  const jwt = req.headers.get("Authorization")?.replace(/^Bearer /, "");
  const { data: u } = jwt ? await db.auth.getUser(jwt) : { data: { user: null } };
  if (!u.user) return new Response("forbidden", { status: 403, headers: cors });
  const { data: i } = await db.from("integracoes").select("user_id, google_url, mostrar_titulos").eq("user_id", u.user.id).maybeSingle();
  if (!i?.google_url) {
    await db.from("external_events").delete().eq("user_id", u.user.id);
    return Response.json({ ok: true, importados: 0 }, { headers: cors });
  }
  return Response.json(await importar(db, i as Integracao), { headers: cors });
});

