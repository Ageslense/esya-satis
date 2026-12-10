# Eşya satışı

A one-page catalog of the things I'm selling before moving out: search, category chips, sort, a lightbox per item, and a WhatsApp button pre-filled with the item. No payments. Plain HTML/JS, no build step, hosted on GitHub Pages.

- **Source of truth:** a published Google Sheet. The page reads it on every visit, so edits show up within about 5 minutes (Google's cache) with no deploy.
- **Photos:** in this repo, under `photos/` (1600px) and `photos/thumb/` (600px), with location data stripped.
- **Adding items:** see [PROCESS.md](PROCESS.md).

## Managing items (in the sheet)

| Column | What goes in it |
|---|---|
| `id` | Number. Don't change it. |
| `photo` | File name in `photos/`, e.g. `12.jpg`. Don't change it. |
| `title`, `description` | Free text, edit anytime. |
| `category` | One of: Mobilya, Elektronik, Mutfak, Kitap, Giyim, Dekor, Diğer. |
| `condition` | Çok iyi / İyi / Kullanılmış |
| `price` | Whole lira (`1500`). A currency format like `₺1.500,00` also works. Blank shows "Fiyat sorunuz". |
| `status` | Blank or `available` = for sale. `reserved` / `rezerve` = shown with a badge. `sold` / `satıldı` = hidden. |
| `comps` | The listings the price was based on. Never shown on the page. |

**Safe:** changing any cell below the header row, adding rows, deleting rows.
**Breaks the page:** renaming or deleting a header in row 1, or moving the data to another tab.
**Keep the column order:** the page finds columns by name, but pasted batches arrive in the order above.

## One-time sheet setup

1. Create a new Google Sheet. In cell A1, paste this line, then use *Data → Split text to columns* if it lands in one cell:
   `id,photo,title,category,condition,description,price,status,comps`
2. Protect the header row: select row 1 → *Data → Protect sheets and ranges* → *Set permissions* → "Show a warning when editing this range".
3. *File → Share → Publish to web* → pick the sheet tab (not "Entire document") → *Comma-separated values (.csv)* → *Publish* → copy the link.
4. Put that link in `config.js` as `sheetCsvUrl`, then commit and push. Until then the page reads `items.csv` from this repo.

## Local preview

```
npm install
npm run serve    # http://localhost:4173
npm test
```
