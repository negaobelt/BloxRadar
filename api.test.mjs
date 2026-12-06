// Rode com: npm test   (Node 22+)
import assert from "node:assert/strict";
import handler, { parsePage } from "../netlify/functions/api.mts";

const PAGE = `<html><head><meta property="og:title" content="Obby &amp; Brookhaven &quot;secreto&quot;">
<meta itemprop="datePublished" content="2026-12-04T10:00:00-08:00"></head><body>
<script>var x={"videoDetails":{"lengthSeconds":"42","viewCount":"1234567","author":"x"},"ownerChannelName":"Canal \\u00c1gil"}</script></body></html>`;

const real = globalThis.fetch;
const mock = (fn) => (globalThis.fetch = async (u) => fn(String(u)));
const call = (path) => handler(new Request("https://x.test" + path));

// parsePage
const p = parsePage(PAGE);
assert.deepEqual(p, { title: 'Obby & Brookhaven "secreto"', channel: "Canal Ágil", views: 1234567, publishedAt: "2026-12-04", duration: 42 });
assert.deepEqual(parsePage("<html>consent</html>"), {}); // nada encontrado → nada inventado

// meta completo
mock((u) => u.includes("/oembed")
  ? Response.json({ title: "Obby", author_name: "Canal Ágil", thumbnail_url: "https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg" })
  : new Response(PAGE));
let r = await call("/api/meta?id=abcdefghijk"); let d = await r.json();
assert.equal(r.status, 200); assert.equal(d.title, "Obby"); assert.equal(d.views, 1234567); assert.equal(d.duration, 42);

// só oEmbed (página bloqueada): devolve título/canal, sem views/data
mock((u) => u.includes("/oembed") ? Response.json({ title: "Só título", author_name: "C" }) : new Response("", { status: 429 }));
d = await (await call("/api/meta?id=abcdefghijk")).json();
assert.equal(d.title, "Só título"); assert.equal(d.views, undefined); assert.equal(d.publishedAt, undefined);
assert.match(d.thumb, /i\.ytimg\.com\/vi\/abcdefghijk/);

// tudo falha → 404 (o app abre o formulário manual)
mock(() => { throw new Error("offline"); });
r = await call("/api/meta?id=abcdefghijk"); assert.equal(r.status, 404);

// id inválido e health
assert.equal((await call("/api/meta?id=../etc")).status, 400);
assert.equal((await (await call("/api/health")).json()).needsApiKey, false);
globalThis.fetch = real;
console.log("api: todos os testes passaram");
