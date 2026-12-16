import { put, head } from "@vercel/blob";
import { randomUUID } from "node:crypto";

const ENTRIES = ["01","02","03","04","05","06","07","08","09","10","11"];
const CLOSE = Date.UTC(2026, 11, 31, 20, 0); // midnight UAE time, 31 Dec 2026
const COOKIE = "kuec_voter";
const okVoter = v => typeof v === "string" && /^[A-Za-z0-9-]{8,64}$/.test(v);

function readCookie(req) {
  const raw = req.headers.cookie || "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === COOKIE) return decodeURIComponent(v.join("="));
  }
  return null;
}

function setCookie(res, voter) {
  // httpOnly: the page cannot read or change it; lasts one year
  res.setHeader("Set-Cookie",
    `${COOKIE}=${voter}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`);
}

async function existingVote(voter) {
  try {
    const h = await head(`votes/${voter}.json`);
    const r = await fetch(h.url + "?t=" + Date.now(), { cache: "no-store" });
    const j = await r.json();
    return j.entry || null;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    let voter = readCookie(req);

    if (req.method === "GET") {
      if (!okVoter(voter)) { voter = randomUUID(); setCookie(res, voter); }
      return res.status(200).json({ voter, entry: await existingVote(voter) });
    }

    if (req.method === "POST") {
      if (Date.now() >= CLOSE) return res.status(403).json({ error: "Voting has closed." });
      if (!okVoter(voter)) return res.status(400).json({ error: "Please reload the page and try again." });
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const { entry } = body;
      if (!ENTRIES.includes(entry)) return res.status(400).json({ error: "Unknown entry." });

      const already = await existingVote(voter);
      if (already) return res.status(409).json({ error: "You have already voted.", entry: already });

      try {
        await put(`votes/${voter}.json`, JSON.stringify({ entry, at: Date.now() }), {
          access: "public", contentType: "application/json",
          addRandomSuffix: false, allowOverwrite: false
        });
      } catch {
        // Lost a race with a second submit from the same browser: report the vote that was kept
        const kept = await existingVote(voter);
        return res.status(409).json({ error: "You have already voted.", entry: kept || entry });
      }
      return res.status(200).json({ ok: true, entry });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed." });
  } catch (e) {
    return res.status(500).json({ error: "Server error. Please try again." });
  }
}
