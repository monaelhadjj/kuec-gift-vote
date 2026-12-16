import { put, head } from "@vercel/blob";

const ENTRIES = ["01","02","03","04","05","06","07","08","09","10","11"];
const CLOSE = Date.UTC(2026, 11, 31, 20, 0); // midnight UAE time, 31 Dec 2026
const okVoter = v => typeof v === "string" && /^[A-Za-z0-9-]{8,64}$/.test(v);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      const voter = req.query.voter;
      if (!okVoter(voter)) return res.status(400).json({ error: "bad voter" });
      try {
        const h = await head(`votes/${voter}.json`);
        const r = await fetch(h.url + "?t=" + Date.now(), { cache: "no-store" });
        const j = await r.json();
        return res.status(200).json({ entry: j.entry || null });
      } catch {
        return res.status(200).json({ entry: null });
      }
    }
    if (req.method === "POST") {
      if (Date.now() >= CLOSE) return res.status(403).json({ error: "Voting has closed" });
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const { voter, entry } = body;
      if (!okVoter(voter) || !ENTRIES.includes(entry)) return res.status(400).json({ error: "bad vote" });
      await put(`votes/${voter}.json`, JSON.stringify({ entry, at: Date.now() }), {
        access: "public", contentType: "application/json",
        addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60
      });
      return res.status(200).json({ ok: true, entry });
    }
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "method not allowed" });
  } catch (e) {
    return res.status(500).json({ error: "server error" });
  }
}
