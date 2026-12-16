import { list, del } from "@vercel/blob";

// Temporary one-time endpoint to clear trial votes. Removed after use.
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const t = req.query.token;
  if (!process.env.RESET_TOKEN || t !== process.env.RESET_TOKEN) return res.status(401).json({ error: "unauthorized" });
  let deleted = 0, cursor;
  do {
    const page = await list({ prefix: "votes/", cursor, limit: 1000 });
    if (page.blobs.length) { await del(page.blobs.map(b => b.url)); deleted += page.blobs.length; }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  const left = (await list({ prefix: "votes/", limit: 10 })).blobs.length;
  return res.status(200).json({ deleted, remaining: left });
}
