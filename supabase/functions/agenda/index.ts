// Ritmo: lê as agendas da própria pessoa (endereço iCal secreto guardado em config/agenda) e devolve os compromissos da janela pedida (até 62 dias atrás e 120 à frente).
// Não usa segredo próprio: lê só o documento da pessoa que fez o pedido (RLS da tabela docs).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { expandir } from "./ics.ts";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });
/* só endereços de agenda conhecidos (evita a função buscar qualquer endereço) */
const permitido = (u: URL) => u.protocol === "https:" && (["calendar.google.com", "outlook.live.com", "outlook.office365.com"].includes(u.hostname) || u.hostname.endsWith(".icloud.com"));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } }, auth: { persistSession: false } });
  const { data: u } = await db.auth.getUser(); if (!u?.user) return json({ erro: "login" }, 401);
  const { data: doc } = await db.from("docs").select("data").eq("path", "config/agenda").eq("deleted", false).maybeSingle();
  const corpo = await req.json().catch(() => ({})), tz = typeof corpo.tz === "string" ? corpo.tz : "America/Sao_Paulo";
  const dias = (v: unknown, padrao: number, max: number) => Math.min(max, Math.max(1, Math.round(Number(v) || padrao)));
  const antes = dias(corpo.antes, 1, 62), depois = dias(corpo.depois, 7, 120);
  const de = Date.now() - (antes + 1) * 86400000, ate = Date.now() + (depois + 1) * 86400000, urls: string[] = (doc?.data?.urls || []).slice(0, 5);
  const eventos: unknown[] = [], erros: number[] = [];
  await Promise.all(urls.map(async (s, i) => {
    try {
      const url = new URL(String(s).trim().replace(/^webcal:/i, "https:")); if (!permitido(url)) throw new Error("endereço");
      const r = await fetch(url, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error(String(r.status));
      for (const e of expandir(await r.text(), de, ate, tz)) eventos.push({ ...e, cal: i });
    } catch { erros.push(i); }
  }));
  return json({ eventos, erros, antes, depois });
});
