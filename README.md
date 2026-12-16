# KUEC Gift Challenge – employee vote

Static voting page (`index.html`) + two Vercel Functions:
- `api/vote.js` – saves one vote per browser in Vercel Blob (`votes/<voter>.json`), closes 31 Dec 2026 (UAE time).
- `api/results.js` – live tally, protected by the `ADMIN_KEY` environment variable. View at `/results`.

Needs a Vercel Blob store connected to the project (provides `BLOB_READ_WRITE_TOKEN`) and an `ADMIN_KEY` env var.
