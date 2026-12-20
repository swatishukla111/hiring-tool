// Search backend for Vercel.
// Never write the key or password in this file. Add them in Vercel as Environment Variables:
//   SERPER_KEY     your Serper API key
//   TEAM_PASSWORD  the access code in the shared link (16 or more letters, numbers, - or _)

const reply = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
});

async function same(a, b) {
  const hash = async s => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

// Google sometimes returns a redirect link instead of the profile itself. Reads where it points, without opening LinkedIn.
async function realLink(link) {
  try {
    const u = new URL(link);
    if (u.protocol !== "https:" || u.hostname !== "www.google.com" || u.pathname !== "/goto") return link;
    const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(5000) });
    return r.headers.get("location") || "";
  } catch { return ""; }
}

export async function POST(request) {
  const key = process.env.SERPER_KEY, password = process.env.TEAM_PASSWORD;
  if (!key || !password || password.length < 16) return reply(500, { message: "Setup is not finished in Vercel" });
  if (!await same(request.headers.get("X-Team-Password") || "", password)) return reply(401, { message: "This link no longer works. Ask for a new one." });

  let q;
  try { q = (await request.json()).q; } catch { return reply(400, { message: "Bad request" }); }
  // Only profile searches are allowed, so the key cannot be used for anything else
  if (typeof q !== "string" || q.length > 200 || !q.startsWith("site:linkedin.com/in "))
    return reply(400, { message: "This search is not allowed" });

  try {
    const r = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-KEY": key },
      body: JSON.stringify({ q, gl: "in", num: 10 })
    });
    const d = await r.json();
    if (!r.ok) return reply(502, { message: "Serper: " + (d.message || r.status) });
    const organic = await Promise.all((d.organic || []).map(async o => ({ title: o.title, link: await realLink(o.link), snippet: o.snippet })));
    return reply(200, { organic });
  } catch { return reply(502, { message: "Could not reach Serper" }); }
}
