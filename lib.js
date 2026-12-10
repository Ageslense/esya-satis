// Pure logic: no DOM. Tested in test/lib.test.js.

/** Parse CSV text (RFC 4180: quoted fields, escaped quotes, embedded newlines). */
export function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const REQUIRED = ["id", "photo", "title", "price"];

const STATUS = {
  sold: "sold", "satıldı": "sold", satildi: "sold",
  reserved: "reserved", rezerve: "reserved",
};

/** Turn sheet rows (first row = headers) into items. Columns are found by header name. */
export function rowsToItems(rows) {
  const [head = [], ...body] = rows;
  const col = Object.fromEntries(head.map((h, i) => [h.trim().toLowerCase(), i]));
  const missing = REQUIRED.filter((name) => !(name in col));
  if (missing.length) throw new Error(`Tabloda şu sütun(lar) eksik: ${missing.join(", ")}`);
  const get = (r, name) => (name in col ? (r[col[name]] ?? "").trim() : "");

  return body
    .map((r) => {
      // Whole lira only: drop a kuruş part ("1.500,00", "1500.50"), keep thousands separators.
      const digits = get(r, "price").replace(/[.,]\d{1,2}\s*$/, "").replace(/\D/g, "");
      return {
        id: Number(get(r, "id")) || 0,
        photo: get(r, "photo"),
        title: get(r, "title"),
        category: get(r, "category"),
        condition: get(r, "condition"),
        description: get(r, "description"),
        price: digits ? Number(digits) : null,
        status: STATUS[get(r, "status").toLocaleLowerCase("tr")] ?? "available",
      };
    })
    .filter((item) => item.title && item.photo);
}

/** Reserved items are still for sale; only sold ones disappear. */
export const isForSale = (item) => item.status !== "sold";

const TR_MAP = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };

/** Lowercase and strip Turkish letters/accents so "çalışma" matches "calisma". */
export function fold(s) {
  return s
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (c) => TR_MAP[c])
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/** The items to show: sold hidden, then search, category filter and sort. */
export function visibleItems(items, { query = "", category = "", sort = "newest" } = {}) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const byPrice = (dir) => (a, b) =>
    (a.price === null) - (b.price === null) || dir * ((a.price ?? 0) - (b.price ?? 0)) || b.id - a.id;
  const sorters = {
    newest: (a, b) => b.id - a.id,
    "price-asc": byPrice(1),
    "price-desc": byPrice(-1),
  };
  return items
    .filter(isForSale)
    .filter((i) => !category || i.category === category)
    .filter((i) => {
      const hay = fold(`${i.title} ${i.description}`);
      return words.every((w) => hay.includes(w));
    })
    .sort(sorters[sort] ?? sorters.newest);
}

export function formatPrice(price) {
  return price === null ? "Fiyat sorunuz" : `${price.toLocaleString("tr-TR")} ₺`;
}

/** wa.me link, pre-filled with the item when one is given. */
export function waLink(phone, item) {
  const text = item
    ? `Merhaba, #${item.id} ${item.title} (${formatPrice(item.price)}) hâlâ satılık mı?`
    : "Merhaba, eşya satışı hakkında yazıyorum.";
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}
