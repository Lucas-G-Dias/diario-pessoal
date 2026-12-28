// Ritmo: envia os lembretes (roda a cada 15 min pelo pg_cron)
// Segredos (só no Supabase): VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, CRON_SECRET
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { PLANO } from "./plano.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT")!, Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);
const WINDOW = 15; // minutos: o mesmo intervalo do cron

type Doc = { path: string; data: Record<string, any> };
type Note = { key: string; title: string; body: string; url: string };

/* data e hora locais no fuso do aparelho */
function localNow(tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return { iso: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) % 24 * 60 + Number(p.minute), dow };
}
const toMin = (hhmm?: string) => { if (!hhmm) return -1; const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
const due = (hhmm: string | undefined, now: number) => { const t = toMin(hhmm); return t >= 0 && now >= t && now < t + WINDOW; };


/* leitura do dia no plano anual: datas a partir das âncoras, pulando os domingos.
   Modo "na ordem" (padrão, igual ao app): a primeira leitura não feita que ficou para trás vira a de hoje. */
function leituraAno(cfgAno: any, iso: string, docs: Doc[]): string | null {
  if (!cfgAno?.ancoras?.length) return null;
  const add = (d: string, n: number) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const dom = (d: string) => new Date(d + "T12:00:00Z").getUTCDay() === 0, prox = (d: string) => { while (dom(d)) d = add(d, 1); return d; };
  if (dom(iso)) return "domingo";
  /* "um livro de cada vez" (tipo livro): monta os dias como o app (planoLivro em js/11a-ano.js), diário em livlog/ */
  const livro = cfgAno.tipo === "livro", NT = ["Mt", "Mc", "Lc", "Jo", "At", "Rm", "1Co", "2Co", "Gl", "Ef", "Fp", "Cl", "1Ts", "2Ts", "1Tm", "2Tm", "Tt", "Fm", "Hb", "Tg", "1Pe", "2Pe", "1Jo", "2Jo", "3Jo", "Jd", "Ap"];
  const ks = Object.keys(PLANO.nomes as any), nt = ks.filter((k) => NT.includes(k)), at = ks.filter((k) => !NT.includes(k)), ev = ["Mc", "Lc", "Jo", "Mt"], o = cfgAno.ordemLivros || "nt", caps = Number(cfgAno.caps) || 3;
  const ordem = o === "biblia" ? ks : o === "evangelhos" ? [...ev, ...nt.filter((k) => !ev.includes(k)), ...at] : [...nt, ...at];
  const dias: any[] = livro ? ordem.flatMap((b) => { const n = (PLANO.nomes as any)[b][1], out: any[] = []; for (let a = 1; a <= n; a += caps) out.push([[b, a, Math.min(n, a + caps - 1)]]); return out; }) : PLANO.plan;
  const N = dias.length;
  const datas = (ancoras: any[]) => { const anc = [...ancoras].sort((a, b) => a.idx - b.idx), out: string[] = [];
    anc.forEach((a, k) => { const end = k + 1 < anc.length ? anc[k + 1].idx : N; let d = prox(a.data); for (let i = a.idx; i < end; i++) { out[i] = d; d = prox(add(d, 1)); } }); return out; };
  const anc = [...cfgAno.ancoras];
  if (cfgAno.ordem !== false && iso >= (cfgAno.start || "")) {
    const pre = livro ? "livlog/" : "anolog/", log = new Map(docs.filter((d) => d.path.startsWith(pre)).map((d) => [Number(d.path.slice(7)), d.data]));
    let k = 0; while (k < N && log.get(k)?.p) k++;
    if (k < N) { const base = datas(anc);
      if (k > 0 && log.get(k - 1)?.c === iso && base[k - 1] < iso) anc.push({ idx: k - 1, data: iso });
      else if (base[k] < iso) anc.push({ idx: k, data: iso }); }
  }
  const i = datas(anc).indexOf(iso); if (i < 0) return null;
  const seg = dias[i].map(([b, a, z]: any) => { const [n, c] = (PLANO.nomes as any)[b]; return c === 1 ? n : `${n} ${a === z ? a : a + "–" + z}`; }).join(", ");
  if (livro) return seg; const ps = PLANO.ps[i % PLANO.ps.length]; return `${seg} · ${ps.length === 1 ? "Salmo " + ps[0] : `Salmo 119:${ps[1]}–${ps[2]}`}`;
}

function plan(docs: Doc[], tz: string): Note[] {
  const L = localNow(tz), get = (p: string) => docs.find((d) => d.path === p)?.data;
  const cfg = get("config/main") || {}, r = { leitura: "21:00", treino: "18:00", devocional: "07:00", escrita: "", habitos: true, resumo: true, semana: true, dieta: true, ...(cfg.remind || {}) };
  const goalPages = cfg.goalPages || 20, read = get(`reading/${L.iso}`)?.pages || 0, log = get(`habitlog/${L.iso}`)?.ids || {};
  const habits = docs.filter((d) => d.path.startsWith("habits/")).map((d) => ({ id: d.path.slice(7), ...d.data }))
    .filter((h) => !h.paused && (!h.days?.length || h.days.includes(L.dow)) && (!h.created || h.created <= L.iso));
  const done = (h: any) => { const v = log[h.id]; return (v === true ? 1 : Number(v) || 0) >= (h.target || 1); };
  const trained = docs.some((d) => d.path.startsWith("workouts/") && d.data.date === L.iso);
  const devo = docs.some((d) => d.path.startsWith("devos/") && d.data.date === L.iso) || Object.values(get("bible/main")?.read || {}).includes(L.iso);
  const wrote = docs.some((d) => d.path.startsWith("journal/") && d.data.date === L.iso);
  const out: Note[] = [];
  const anoOn = get("bible/main")?.plan === "ano" ? leituraAno(get("plano/ano"), L.iso, docs) : null;
  if (due(r.devocional, L.min) && !devo) out.push({ key: `devo-${L.iso}`, title: anoOn === "domingo" ? "Domingo de revisão" : anoOn ? "Devocional de hoje" : "Devocional",
    body: anoOn === "domingo" ? "Revise a semana, anote o culto e escolha o versículo da semana." : anoOn ? `${anoOn}. Um tempo com Deus antes do dia começar.` : "Um tempo com Deus antes do dia começar. Seu versículo de hoje está esperando.", url: anoOn ? "./#devocional" : "./#devocional" });
  /* domingo 20h: resumo da semana */
  if (r.semana !== false && L.dow === 0 && due("20:00", L.min)) {
    const ini = (() => { const x = new Date(L.iso + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() - 6); return x.toISOString().slice(0, 10); })(), naSemana = (d?: string) => !!d && d >= ini && d <= L.iso;
    const tr = docs.filter((d) => d.path.startsWith("workouts/") && naSemana(d.data.date)).length, pg = docs.filter((d) => d.path.startsWith("reading/") && naSemana(d.path.slice(8))).reduce((a, d) => a + (d.data.pages || 0), 0);
    const dv = docs.filter((d) => d.path.startsWith("devos/") && naSemana(d.data.date)).length;
    out.push({ key: `semana-${L.iso}`, title: "Sua semana", body: [tr ? `${tr} treino${tr > 1 ? "s" : ""}` : "", pg ? `${pg} páginas` : "", dv ? `${dv} devocionais` : ""].filter(Boolean).join(", ") + ". Toque para ver o resumo e fazer a revisão.", url: "./#semana" });
  }
  if (due(r.leitura, L.min) && read < goalPages)
    out.push({ key: `leitura-${L.iso}`, title: "Hora da leitura", body: read ? `Faltam ${goalPages - read} páginas para a meta de hoje.` : `${goalPages} páginas hoje mantêm a sequência viva.`, url: "./#leitura" });
  if (due(r.treino, L.min) && !trained) out.push({ key: `treino-${L.iso}`, title: "Treino de hoje", body: "Ainda não tem treino registrado hoje. Bora?", url: "./#treino" });
  if (due(r.escrita, L.min) && !wrote) out.push({ key: `escrita-${L.iso}`, title: "Escrever", body: "Poucas linhas já bastam. A pergunta do dia está no app.", url: "./#escrita" });
  /* dieta: no horário de cada refeição ainda não marcada */
  const dcfg = get("config/dieta"), dlog = get(`dietalog/${L.iso}`)?.r || {};
  if (r.dieta !== false && dcfg?.refeicoes) for (const m of dcfg.refeicoes) {
    const ok = m.dias === "uteis" ? L.dow > 0 && L.dow < 6 : m.dias === "fds" ? L.dow === 0 || L.dow === 6 : true;
    if (ok && (!m.desde || m.desde <= L.iso) && (!m.ate || m.ate > L.iso) && !dlog[m.id] && due(m.hora, L.min)) out.push({ key: `dieta-${m.id}-${L.iso}`, title: m.nome, body: "Hora da refeição. Depois marque como foi: no plano, fora ou pulei.", url: "./#dieta" });
  }
  if (r.habitos) for (const h of habits) if (!done(h) && due(h.time, L.min))
    out.push({ key: `habito-${h.id}-${L.iso}`, title: h.name, body: h.target > 1 ? `Meta de hoje: ${h.target}×. Marque no app.` : "Lembrete do seu hábito. Marque quando fizer.", url: "./#habitos" });
  if (r.resumo && due("22:00", L.min)) {
    const falta = habits.filter((h) => !done(h)).length, itens = [read < goalPages ? `${goalPages - read} páginas` : "", falta ? `${falta} hábito(s)` : "", cfg.missao?.devocional !== false && !devo ? "o devocional" : ""].filter(Boolean);
    if (itens.length) out.push({ key: `resumo-${L.iso}`, title: "Antes de dormir", body: `Falta ${itens.join(", ")} para fechar o dia e não perder a sequência.`, url: "./#inicio" });
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return new Response("forbidden", { status: 403 });
  const { data: subs } = await db.from("push_subs").select("endpoint,user_id,sub,tz");
  const users = [...new Set((subs || []).map((s) => s.user_id))];
  let sent = 0;
  for (const uid of users) {
    const { data: docs } = await db.from("docs").select("path,data").eq("user_id", uid).eq("deleted", false)
      .or("path.eq.config/main,path.eq.bible/main,path.eq.plano/ano,path.eq.config/dieta,path.like.dietalog/*,path.like.habits/*,path.like.reading/*,path.like.habitlog/*,path.like.workouts/*,path.like.devos/*,path.like.anolog/*,path.like.livlog/*,path.like.journal/*");
    const mine = (subs || []).filter((s) => s.user_id === uid);
    const notes = plan((docs || []) as Doc[], mine[0].tz || "America/Sao_Paulo");
    for (const n of notes) {
      const { error } = await db.from("notif_log").insert({ user_id: uid, key: n.key }); // já enviado? a chave primária barra
      if (error) continue;
      await Promise.allSettled(mine.map(async (s) => {
        try { await webpush.sendNotification(s.sub, JSON.stringify({ title: n.title, body: n.body, url: n.url, tag: n.key }), { TTL: 3600 }); sent++; }
        catch (e) { const c = (e as { statusCode?: number }).statusCode; if (c === 404 || c === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint); }
      }));
    }
  }
  return Response.json({ users: users.length, sent });
});
