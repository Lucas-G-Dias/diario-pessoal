// ARQUIVO PARA COLAR NO PAINEL DO SUPABASE (Edge Functions → função "agenda" → index.ts).
// É a junção de supabase/functions/agenda/index.ts + ics.ts. Gere de novo se mudar um deles.
// Ritmo: lê as agendas da própria pessoa (endereço iCal secreto guardado em config/agenda) e devolve os compromissos da janela pedida (até 62 dias atrás e 120 à frente).
// Não usa segredo próprio: lê só o documento da pessoa que fez o pedido (RLS da tabela docs).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

// Leitor de agenda no formato iCal (.ics), sem dependências: compromissos, repetições (RRULE), exceções e fusos.
// expandir(texto, deMs, ateMs, fusoPadrao) devolve os compromissos que caem na janela.

type Evento = { t: string; ini: string; fim: string; dia: boolean; local: string; desc: string };
type Prop = { p: Record<string, string>; v: string };
type Wall = { y: number; m: number; d: number; h: number; mi: number; s: number };

const desfazer = (s: string) => s.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();

/* "desdobra" as linhas e separa cada VEVENT em propriedades */
function eventos(txt: string) {
  const linhas = txt.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const out: Record<string, Prop[]>[] = []; let cur: Record<string, Prop[]> | null = null, prof = 0;
  for (const l of linhas) {
    if (l === "BEGIN:VEVENT") { cur = {}; prof = 0; continue; }
    if (!cur) continue;
    if (l.startsWith("BEGIN:")) { prof++; continue; }          // VALARM etc. ficam de fora
    if (l.startsWith("END:")) { if (prof) { prof--; continue; } if (l === "END:VEVENT") { out.push(cur); cur = null; } continue; }
    if (prof) continue;
    const i = l.indexOf(":"); if (i < 0) continue;
    const [nome, ...ps] = l.slice(0, i).split(";"), p: Record<string, string> = {};
    for (const x of ps) { const k = x.indexOf("="); if (k > 0) p[x.slice(0, k).toUpperCase()] = x.slice(k + 1).replace(/^"|"$/g, ""); }
    (cur[nome.toUpperCase()] ||= []).push({ p, v: l.slice(i + 1) });
  }
  return out;
}

/* fuso: diferença em ms entre a hora local do fuso e UTC num instante */
function offset(ms: number, tz: string) {
  try {
    const f = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return Date.UTC(+f.year, +f.month - 1, +f.day, +f.hour % 24, +f.minute, +f.second) - Math.floor(ms / 1000) * 1000;
  } catch { return 0; }
}
const paraUtc = (w: Wall, tz: string | null) => {
  const g = Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi, w.s); if (!tz) return g;
  const a = g - offset(g, tz); return g - offset(a, tz);
};

/* valor de data: dia inteiro, UTC (Z), com TZID ou "flutuante" (fuso da pessoa) */
function data(pr: Prop, tzPadrao: string) {
  const v = pr.v.trim(), m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/); if (!m) return null;
  const w: Wall = { y: +m[1], m: +m[2], d: +m[3], h: +(m[4] || 0), mi: +(m[5] || 0), s: +(m[6] || 0) };
  const dia = !m[4] || pr.p.VALUE === "DATE", tz = dia ? null : m[7] ? null : (pr.p.TZID ? fusoIana(pr.p.TZID) : tzPadrao);
  return { w, dia, tz, utc: dia ? Date.UTC(w.y, w.m - 1, w.d) : m[7] ? Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi, w.s) : paraUtc(w, tz) };
}
/* nomes de fuso do Windows/Outlook mais comuns no Brasil */
const fusoIana = (t: string) => ({ "E. South America Standard Time": "America/Sao_Paulo", "SA Eastern Standard Time": "America/Fortaleza", "Central Brazilian Standard Time": "America/Cuiaba", "UTC": "UTC" } as Record<string, string>)[t] || t;

const DIAS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const somaDias = (w: Wall, n: number): Wall => { const x = new Date(Date.UTC(w.y, w.m - 1, w.d + n)); return { ...w, y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() }; };
const diaSem = (w: Wall) => new Date(Date.UTC(w.y, w.m - 1, w.d)).getUTCDay();
const diasNoMes = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/* datas (hora de parede) geradas pela regra de repetição, em ordem, até passar do limite */
function* repeticoes(rr: string, ini: Wall, limite: (w: Wall) => boolean) {
  const r = Object.fromEntries(rr.split(";").map((x) => x.split("=")).map(([k, v]) => [k.toUpperCase(), v]));
  const iv = Math.max(1, +r.INTERVAL || 1), byday = r.BYDAY ? r.BYDAY.split(",") : null, bymd = r.BYMONTHDAY ? r.BYMONTHDAY.split(",").map(Number) : null;
  const bym = r.BYMONTH ? r.BYMONTH.split(",").map(Number) : null;
  const k0 = (w: Wall) => w.y * 10000 + w.m * 100 + w.d, ord = (a: Wall) => k0(a);
  for (let passo = 0, voltas = 0; voltas < 3000; passo++, voltas++) {
    let cand: Wall[] = [];
    if (r.FREQ === "DAILY") cand = [somaDias(ini, passo * iv)];
    else if (r.FREQ === "WEEKLY") {
      const seg = somaDias(ini, -((diaSem(ini) + 6) % 7) + passo * 7 * iv), dias = byday || [DIAS[diaSem(ini)]];
      cand = dias.map((d) => somaDias(seg, (DIAS.indexOf(d.slice(-2)) + 6) % 7)).sort((a, b) => ord(a) - ord(b));
    } else if (r.FREQ === "MONTHLY" || r.FREQ === "YEARLY") {
      const mesTot = (ini.y * 12 + ini.m - 1) + passo * (r.FREQ === "MONTHLY" ? iv : 12 * iv), y = Math.floor(mesTot / 12), m = mesTot % 12 + 1;
      const meses = r.FREQ === "YEARLY" && bym ? bym : [m];
      for (const mm of meses) {
        const n = diasNoMes(y, mm);
        if (byday) for (const b of byday) {
          const mt = b.match(/^([+-]?\d+)?(\w\w)$/); if (!mt) continue; const alvo = DIAS.indexOf(mt[2]), q = mt[1] ? +mt[1] : 0;
          const todos = Array.from({ length: n }, (_, i) => i + 1).filter((d) => new Date(Date.UTC(y, mm - 1, d)).getUTCDay() === alvo);
          for (const d of q ? [todos[q > 0 ? q - 1 : todos.length + q]] : todos) if (d) cand.push({ ...ini, y, m: mm, d });
        }
        else for (const d0 of bymd || [ini.d]) { const d = d0 < 0 ? n + d0 + 1 : d0; if (d >= 1 && d <= n) cand.push({ ...ini, y, m: mm, d }); }
      }
      cand.sort((a, b) => ord(a) - ord(b));
    } else { yield ini; return; }
    for (const c of cand) { if (ord(c) < ord(ini)) continue; if (limite(c)) return; yield c; }
  }
}

function expandir(txt: string, de: number, ate: number, tzPadrao = "America/Sao_Paulo"): Evento[] {
  const evs = eventos(txt), troca = new Map<string, true>(), out: Evento[] = [];
  const chave = (uid: string, ms: number) => uid + "@" + ms;
  for (const e of evs) if (e["RECURRENCE-ID"] && e.UID) { const d = data(e["RECURRENCE-ID"][0], tzPadrao); if (d) troca.set(chave(e.UID[0].v, d.utc), true); }
  for (const e of evs) {
    if (!e.DTSTART || (e.STATUS?.[0].v || "").toUpperCase() === "CANCELLED") continue;
    const ini = data(e.DTSTART[0], tzPadrao); if (!ini) continue;
    const fimD = e.DTEND ? data(e.DTEND[0], tzPadrao) : null;
    let dur = fimD ? fimD.utc - ini.utc : ini.dia ? 86400000 : 0;
    if (!fimD && e.DURATION) { const m = e.DURATION[0].v.match(/P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?/); if (m) dur = ((+m[1] || 0) * 7 * 86400 + (+m[2] || 0) * 86400 + (+m[3] || 0) * 3600 + (+m[4] || 0) * 60 + (+m[5] || 0)) * 1000; }
    const t = desfazer(e.SUMMARY?.[0].v || "(sem título)"), local = desfazer(e.LOCATION?.[0].v || ""), desc = desfazer(e.DESCRIPTION?.[0].v || "").replace(/<[^>]+>/g, " ").trim().slice(0, 800), uid = e.UID?.[0].v || "";
    const fora = new Set<number>();
    for (const x of e.EXDATE || []) for (const v of x.v.split(",")) { const d = data({ p: x.p, v }, tzPadrao); if (d) fora.add(d.utc); }
    const poe = (ms: number) => { if (ms < ate && ms + Math.max(dur, 1) > de) out.push({ t, local, desc, dia: ini.dia,
      ini: ini.dia ? new Date(ms).toISOString().slice(0, 10) : new Date(ms).toISOString(), fim: ini.dia ? new Date(ms + dur).toISOString().slice(0, 10) : new Date(ms + dur).toISOString() }); };
    const rr = e.RRULE?.[0].v;
    if (!rr || e["RECURRENCE-ID"]) { poe(ini.utc); continue; }
    const r = Object.fromEntries(rr.split(";").map((x) => x.split("=")).map(([k, v]) => [k.toUpperCase(), v]));
    const ateR = r.UNTIL ? data({ p: {}, v: r.UNTIL }, ini.tz || tzPadrao)?.utc ?? Infinity : Infinity, maxN = r.COUNT ? +r.COUNT : Infinity;
    const ms = (w: Wall) => ini.dia ? Date.UTC(w.y, w.m - 1, w.d) : paraUtc(w, ini.tz);
    let n = 0;
    for (const w of repeticoes(rr, ini.w, (w) => ms(w) >= ate || ms(w) > ateR)) {
      if (++n > maxN) break; const x = ms(w);
      if (fora.has(x) || troca.has(chave(uid, x))) continue; poe(x);
    }
  }
  return out.sort((a, b) => a.ini.localeCompare(b.ini));
}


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
