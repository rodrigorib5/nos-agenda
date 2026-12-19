// Chamada a cada minuto pelo pg_cron. Envia notificação push dos lembretes que venceram.
import { createClient } from "npm:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush@0.5.0";
import { hhmm, hoje, ocorrencias, somarDias, type EventoBase } from "../_shared/tempo.ts";

interface Evento extends EventoBase {
  household_id: string;
  title: string;
  owner: number | null;
  location: string | null;
  reminder_minutes: number;
}

const JANELA_MS = 5 * 60_000; // lembretes atrasados até 5 min ainda saem; mais que isso é descartado

let servidor: webpush.ApplicationServer | null = null;
async function appServer() {
  if (!servidor) {
    const chaves = await webpush.importVapidKeys(JSON.parse(Deno.env.get("VAPID_KEYS_JSON")!), { extractable: false });
    servidor = await webpush.ApplicationServer.new({
      contactInformation: Deno.env.get("VAPID_CONTACT") ?? "mailto:nos-agenda@example.com",
      vapidKeys: chaves,
    });
  }
  return servidor;
}

function quando(min: number): string {
  if (min === 0) return "Agora";
  if (min < 60) return `Em ${min} min`;
  if (min < 1440) return `Em ${min / 60} h`;
  return min === 1440 ? "Amanhã" : `Em ${min / 1440} dias`;
}

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) {
    return new Response("forbidden", { status: 403 });
  }
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  const agora = Date.now();
  const { data: eventos, error } = await db
    .from("events")
    .select("id, household_id, title, owner, location, starts_at, ends_at, all_day, repeat, repeat_until, exdates, reminder_minutes")
    .eq("deleted", false)
    .not("reminder_minutes", "is", null)
    .or(`repeat.neq.none,starts_at.gte.${new Date(agora - 86_400_000).toISOString()}`);
  if (error) return new Response(error.message, { status: 500 });

  const d0 = hoje(new Date(agora));
  const devidos = ocorrencias(eventos as Evento[], somarDias(d0, -1), somarDias(d0, 8)).filter((o) => {
    const alvo = o.inicio.getTime() - o.evento.reminder_minutes * 60_000;
    return alvo <= agora && alvo > agora - JANELA_MS;
  });
  if (!devidos.length) return Response.json({ enviados: 0 });

  const lares = [...new Set(devidos.map((o) => o.evento.household_id))];
  const { data: membros } = await db.from("members").select("user_id, household_id, slot").in("household_id", lares);
  const { data: inscricoes } = await db
    .from("push_subscriptions")
    .select("endpoint, user_id, p256dh, auth")
    .in("user_id", (membros ?? []).map((m) => m.user_id));

  const app = await appServer();
  let enviados = 0;
  for (const o of devidos) {
    // marca antes de enviar: se duas execuções se sobrepõem, só uma passa
    const { data: marcado } = await db
      .from("reminders_sent")
      .upsert({ event_id: o.evento.id, occurrence_start: o.inicio.toISOString() }, { ignoreDuplicates: true, onConflict: "event_id,occurrence_start" })
      .select();
    if (!marcado?.length) continue;

    const destinatarios = (membros ?? [])
      .filter((m) => m.household_id === o.evento.household_id && (o.evento.owner === null || m.slot === o.evento.owner))
      .map((m) => m.user_id);
    const corpo = [o.evento.all_day ? "Dia todo" : hhmm(o.inicio), o.evento.location].filter(Boolean).join(" · ");
    const payload = JSON.stringify({
      title: `${quando(o.evento.reminder_minutes)}: ${o.evento.title}`,
      body: corpo,
      tag: `${o.evento.id}:${o.inicio.toISOString()}`,
      dia: o.dia,
    });
    for (const s of (inscricoes ?? []).filter((i) => destinatarios.includes(i.user_id))) {
      try {
        await app.subscribe({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }).pushTextMessage(payload, {
          ttl: 3600,
        } as webpush.PushMessageOptions);
        enviados++;
      } catch (e) {
        if (e instanceof webpush.PushMessageError && e.isGone()) {
          await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        } else {
          console.error("push falhou", s.endpoint.slice(0, 40), e);
        }
      }
    }
  }
  return Response.json({ enviados });
});
