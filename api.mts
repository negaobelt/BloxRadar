import type { Config } from "@netlify/functions";

// Sem chave de API, sem Google Cloud, sem custo.
// Lê apenas dados públicos: oEmbed do YouTube (título, canal, miniatura)
// e, quando disponível, a página pública do vídeo (views, data, duração).
// Tudo que não for encontrado simplesmente não é devolvido — nada é inventado.

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const get = (url: string) =>
  fetch(url, {
    headers: { "User-Agent": UA, "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.5", Cookie: "CONSENT=YES+1; SOCS=CAI" },
    signal: AbortSignal.timeout(7000),
  });

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

const metaTag = (html: string, prop: string) => {
  const m = new RegExp(`<meta[^>]+(?:property|itemprop|name)="${prop}"[^>]+content="([^"]*)"`, "i").exec(html);
  return m ? decode(m[1]) : undefined;
};

export function parsePage(html: string) {
  const out: Record<string, any> = {};
  const title = metaTag(html, "og:title");
  if (title) out.title = title;
  const own = /"ownerChannelName":"((?:[^"\\]|\\.)*)"/.exec(html);
  const link = /itemprop="author"[\s\S]{0,400}?<link[^>]+itemprop="name"[^>]+content="([^"]*)"/i.exec(html);
  if (own) { try { out.channel = JSON.parse(`"${own[1]}"`); } catch {} }
  else if (link) out.channel = decode(link[1]);
  const vc = /"viewCount":"(\d+)"/.exec(html);
  if (vc) out.views = +vc[1];
  const dp = metaTag(html, "datePublished") || metaTag(html, "uploadDate");
  if (dp && /^\d{4}-\d{2}-\d{2}/.test(dp)) out.publishedAt = dp.slice(0, 10);
  const ls = /"lengthSeconds":"(\d+)"/.exec(html);
  if (ls && +ls[1] > 0) out.duration = +ls[1];
  return out;
}

async function lookup(id: string) {
  const out: Record<string, any> = { id, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
  try {
    const r = await get(`https://www.youtube.com/oembed?url=${encodeURIComponent("https://www.youtube.com/watch?v=" + id)}&format=json`);
    if (r.ok) {
      const d: any = await r.json();
      if (d.title) out.title = d.title;
      if (d.author_name) out.channel = d.author_name;
      if (typeof d.thumbnail_url === "string" && d.thumbnail_url.startsWith("https://i.ytimg.com/")) out.thumb = d.thumbnail_url;
    }
  } catch {}
  try {
    const r = await get(`https://www.youtube.com/watch?v=${id}`);
    if (r.ok) {
      const p = parsePage(await r.text());
      for (const [k, v] of Object.entries(p)) if (out[k] === undefined) out[k] = v;
    }
  } catch {}
  return out;
}

export default async (req: Request) => {
  const u = new URL(req.url);
  const route = u.pathname.replace(/^\/api\//, "");
  if (route === "health") return Response.json({ ok: true, needsApiKey: false });
  if (route === "meta") {
    const id = u.searchParams.get("id") || "";
    if (!/^[\w-]{11}$/.test(id)) return Response.json({ error: "ID de vídeo inválido", code: "bad_id" }, { status: 400 });
    const d = await lookup(id);
    if (!d.title) return Response.json({ error: "Não foi possível ler os dados públicos desse vídeo.", code: "not_found" }, { status: 404 });
    return Response.json(d, { headers: { "Cache-Control": "public, max-age=3600" } });
  }
  return Response.json({ error: "Rota não encontrada", code: "not_found" }, { status: 404 });
};

export const config: Config = { path: ["/api/health", "/api/meta"], method: "GET" };
