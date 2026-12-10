# Adding items: the AI pass

Runbook for a Claude session. Trigger: Alp says "process the photos in `<folder>`".
Batches of about 30 photos per session; for more, process 30, commit, and continue in a fresh session (the ledger makes reruns safe).

## 1. Process the photos

```
npm install            # first time only
npm run photos -- "<folder>"
```

This assigns the next ids, writes `photos/<id>.jpg` and `photos/thumb/<id>.jpg` with metadata (GPS) stripped, and records a hash of each photo in `processed.json` so it's never added twice, even if renamed. Originals are untouched. Report any FAILED lines to Alp (HEIC: ask him to switch the camera to JPEG / "Most Compatible").

## 2. Describe each item

Look at `photos/<id>.jpg` for each new id. One photo = one item; a pile of books or knickknacks is one bundle item.

- **title:** Turkish, short, the way a Letgo or Sahibinden title reads. Brand and model if visible (`IKEA Malm çalışma masası`, `Roman seti (20 kitap)`).
- **category:** exactly one of the list in `config.js`.
- **condition:** `Çok iyi`, `İyi` or `Kullanılmış`, judged from the photo.
- **description:** 1–2 Turkish lines: what it is, brand, and any visible flaw. Never invent sizes or specs you can't see.

## 3. Price it (Alp's rules)

1. **Baseline:** the typical asking price for the same or a similar *used* item in Turkey: Sahibinden, Letgo, Dolap, Facebook Marketplace. Sahibinden blocks scraping: use web search results and snippets.
2. **Discount:** 15–20% under that baseline. Alp is moving and wants things gone.
3. **Round:** to ₺50 steps under ₺1,000, ₺100 steps up to ₺5,000, ₺250 steps above.
4. **Always give a price.** With no comparable listings, estimate anyway, start `comps` with `TAHMİN:`, and flag the item in the summary.
5. No free items. Bundles get one price.
6. **comps:** a short note, e.g. `Letgo 1.800 ₺, Sahibinden 2.000 ₺ (link)`.

## 4. Hand over the rows

Build the rows (keep them out of the repo: it is public, and `comps` is not for buyers): one line per item, **no header**, tab-separated, columns in this order:

```
id  photo  title  category  condition  description  price  status  comps
```

`photo` = `<id>.jpg`, `price` = digits only, `status` = `available`. No tabs or line breaks inside a field.

Commit and push `photos/` and `processed.json` (Pages redeploys in about a minute). Then give Alp:

- the TSV in a code block, with "paste into the first empty cell of column A",
- a short summary of id, title and price, with `TAHMİN` items and any price you're unsure about flagged.
