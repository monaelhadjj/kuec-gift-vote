import { list } from "@vercel/blob";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const key = req.headers["x-admin-key"];
  if (!process.env.ADMIN_KEY || key !== process.env.ADMIN_KEY) return res.status(401).json({ error: "wrong key" });
  try {
    const blobs = [];
    let cursor;
    do {
      const page = await list({ prefix: "votes/", cursor, limit: 1000 });
      blobs.push(...page.blobs);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    const counts = {};
    const batch = 25;
    for (let i = 0; i < blobs.length; i += batch) {
      const got = await Promise.all(blobs.slice(i, i + batch).map(b =>
        fetch(b.url + "?t=" + Date.now(), { cache: "no-store" }).then(r => r.json()).catch(() => null)));
      for (const g of got) if (g && typeof g.entry === "string") counts[g.entry] = (counts[g.entry] || 0) + 1;
    }
    return res.status(200).json({ total: Object.values(counts).reduce((a, b) => a + b, 0), counts });
  } catch (e) {
    return res.status(500).json({ error: "server error" });
  }
}
