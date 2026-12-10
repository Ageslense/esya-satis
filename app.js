import { CONFIG } from "./config.js";
import { parseCSV, rowsToItems, visibleItems, waLink, formatPrice, isForSale } from "./lib.js";

const photoUrl = (item, size = "") => `photos/${size && size + "/"}${encodeURIComponent(item.photo)}`;

const $ = (id) => document.getElementById(id);
const state = { items: [], query: "", category: "", sort: "newest" };

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function badges(item) {
  const out = [];
  if (item.status === "reserved") out.push(el("span", "badge reserved", "Rezerve"));
  if (item.condition) out.push(el("span", "badge", item.condition));
  return out;
}

function card(item) {
  const btn = el("button", "card");
  btn.type = "button";
  const img = el("img");
  img.src = photoUrl(item, "thumb");
  img.onerror = () => { img.onerror = null; img.src = photoUrl(item); };
  img.alt = item.title;
  img.loading = "lazy";
  const body = el("div", "card-body");
  const tags = el("p", "badges");
  tags.append(...badges(item));
  body.append(tags, el("h3", "", item.title), el("p", "price", formatPrice(item.price)));
  btn.append(img, body);
  btn.addEventListener("click", () => openLightbox(item));
  return btn;
}

function openLightbox(item) {
  $("lb-img").src = photoUrl(item);
  $("lb-img").alt = item.title;
  $("lb-badges").replaceChildren(...badges(item));
  $("lb-title").textContent = item.title;
  $("lb-price").textContent = formatPrice(item.price);
  $("lb-desc").textContent = item.description;
  $("lb-wa").href = waLink(CONFIG.phone, item);
  $("lightbox").showModal();
}

function renderChips() {
  const present = new Set(state.items.filter(isForSale).map((i) => i.category).filter(Boolean));
  // Fixed list first, then any category typed in the sheet that isn't on it.
  const cats = [...CONFIG.categories.filter((c) => present.has(c)), ...[...present].filter((c) => !CONFIG.categories.includes(c))];
  const chips = [["", "Tümü"], ...cats.map((c) => [c, c])].map(([value, label]) => {
    const chip = el("button", "chip", label);
    chip.type = "button";
    chip.setAttribute("aria-pressed", String(state.category === value));
    chip.addEventListener("click", () => { state.category = value; renderChips(); render(); });
    return chip;
  });
  $("chips").replaceChildren(...chips);
}

function render() {
  const shown = visibleItems(state.items, state);
  $("grid").replaceChildren(...shown.map(card));
  $("count").textContent = shown.length ? `${shown.length} ürün` : "";
  const anyForSale = state.items.some(isForSale);
  $("empty").hidden = shown.length > 0;
  $("empty").textContent = anyForSale ? "Aramanla eşleşen ürün yok." : "Henüz ürün eklenmedi. Yakında!";
}

async function load() {
  const url = CONFIG.sheetCsvUrl
    ? `${CONFIG.sheetCsvUrl}${CONFIG.sheetCsvUrl.includes("?") ? "&" : "?"}t=${Date.now()}`
    : "items.csv";
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Liste yüklenemedi (${res.status})`);
  return rowsToItems(parseCSV(await res.text()));
}

$("wa-general").href = waLink(CONFIG.phone);
$("search").addEventListener("input", (e) => { state.query = e.target.value; render(); });
$("sort").addEventListener("change", (e) => { state.sort = e.target.value; render(); });
$("lb-close").addEventListener("click", () => $("lightbox").close());
$("lightbox").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

load()
  .then((items) => { state.items = items; renderChips(); render(); })
  .catch((err) => {
    $("empty").hidden = false;
    $("empty").textContent = `${err.message}. Lütfen biraz sonra tekrar deneyin.`;
    console.error(err);
  });
