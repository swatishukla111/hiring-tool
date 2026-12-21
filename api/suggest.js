// Suggests scoring words for a job title, using Google Gemini's free tier.
// Add GEMINI_KEY in Vercel as an Environment Variable. Without it, the page uses its own built-in list.
// Only the job titles are sent to Google here. AI scoring of candidates is in assess.js.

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

export async function POST(request) {
  const key = process.env.GEMINI_KEY, password = process.env.TEAM_PASSWORD;
  if (!password || password.length < 16) return reply(500, { message: "Setup is not finished in Vercel" });
  if (!await same(request.headers.get("X-Team-Password") || "", password)) return reply(401, { message: "This link no longer works. Ask for a new one." });

  let titles;
  try { titles = (await request.json()).titles; } catch { return reply(400, { message: "Bad request" }); }
  if (typeof titles !== "string" || !titles.trim() || titles.length > 200) return reply(400, { message: "Bad request" });
  if (!key) return reply(200, { words: [] });

  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      signal: AbortSignal.timeout(9000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You help a hospital in India shortlist candidates. The user message is a list of job titles and nothing else. Reply with 10 short skills or terms that good candidates for those titles usually write on their LinkedIn profile. Each is 1 to 3 words, specific to the job, in Indian English. No soft skills, no job titles, no city names, and nothing about age, gender, religion, caste or marital status." }] },
        contents: [{ role: "user", parts: [{ text: titles }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json", responseSchema: { type: "ARRAY", items: { type: "STRING" } } }
      })
    });
    if (!r.ok) return reply(200, { words: [] });
    const d = await r.json();
    const list = JSON.parse(d.candidates[0].content.parts.map(p => p.text || "").join(""));
    const words = [...new Set(list.filter(w => typeof w === "string").map(w => w.trim()).filter(w => /^[\p{L}\d][\p{L}\d &+/.-]{1,29}$/u.test(w)))].slice(0, 12);
    return reply(200, { words });
  } catch { return reply(200, { words: [] }); }
}
