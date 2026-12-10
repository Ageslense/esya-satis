import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCSV, rowsToItems, visibleItems, waLink, formatPrice, fold, isForSale } from "../lib.js";

test("parseCSV handles quotes, commas, newlines and escaped quotes", () => {
  const csv = 'a,b,c\r\n1,"x, y","line1\nline2"\n2,"say ""hi""",\n';
  assert.deepEqual(parseCSV(csv), [
    ["a", "b", "c"],
    ["1", "x, y", "line1\nline2"],
    ["2", 'say "hi"', ""],
  ]);
});

test("parseCSV ignores a trailing empty line", () => {
  assert.deepEqual(parseCSV("a\n1\n"), [["a"], ["1"]]);
});

const header = ["id", "photo", "title", "category", "condition", "description", "price", "status", "comps"];

test("rowsToItems maps by header name, not column order", () => {
  const rows = [
    ["title", "id", "price", "photo"],
    ["Masa", "3", "1500", "3.jpg"],
  ];
  const [item] = rowsToItems(rows);
  assert.equal(item.id, 3);
  assert.equal(item.title, "Masa");
  assert.equal(item.price, 1500);
  assert.equal(item.photo, "3.jpg");
  assert.equal(item.status, "available");
});

test("rowsToItems parses Turkish-formatted prices", () => {
  const rows = [header, ["1", "1.jpg", "A", "", "", "", "₺1.500", "", ""], ["2", "2.jpg", "B", "", "", "", "", "", ""]];
  const [a, b] = rowsToItems(rows);
  assert.equal(a.price, 1500);
  assert.equal(b.price, null);
});

test("rowsToItems drops kuruş decimals from currency-formatted prices", () => {
  const prices = ["₺1.500,00", "1500.50", "1,500", "250 TL", "12.000"];
  const rows = [header, ...prices.map((p, i) => [String(i + 1), "x.jpg", "A", "", "", "", p, "", ""])];
  assert.deepEqual(rowsToItems(rows).map((i) => i.price), [1500, 1500, 1500, 250, 12000]);
});

test("isForSale is false only for sold items", () => {
  assert.equal(isForSale({ status: "sold" }), false);
  assert.equal(isForSale({ status: "reserved" }), true);
  assert.equal(isForSale({ status: "available" }), true);
});

test("rowsToItems normalises status, including Turkish words", () => {
  const rows = [
    header,
    ["1", "1.jpg", "A", "", "", "", "1", " Sold ", ""],
    ["2", "2.jpg", "B", "", "", "", "1", "Rezerve", ""],
    ["3", "3.jpg", "C", "", "", "", "1", "satıldı", ""],
    ["4", "4.jpg", "D", "", "", "", "1", "reserved", ""],
  ];
  assert.deepEqual(rowsToItems(rows).map((i) => i.status), ["sold", "reserved", "sold", "reserved"]);
});

test("rowsToItems skips rows without a title or photo", () => {
  const rows = [header, ["1", "", "A", "", "", "", "1", "", ""], ["", "", "", "", "", "", "", "", ""]];
  assert.equal(rowsToItems(rows).length, 0);
});

test("rowsToItems throws a clear error when a required column is missing", () => {
  assert.throws(() => rowsToItems([["id", "fiyat"]]), /photo/);
});

test("fold makes Turkish text search-friendly", () => {
  assert.equal(fold("ÇAMAŞIR Makinesi İĞNE"), "camasir makinesi igne");
});

const items = [
  { id: 1, title: "Çalışma masası", description: "IKEA", category: "Mobilya", price: 1500, status: "available" },
  { id: 2, title: "Kitap seti", description: "20 roman", category: "Kitap", price: 300, status: "reserved" },
  { id: 3, title: "Tost makinesi", description: "", category: "Mutfak", price: 600, status: "sold" },
  { id: 4, title: "Lamba", description: "masa lambası", category: "Dekor", price: null, status: "available" },
];

test("visibleItems hides sold items", () => {
  assert.deepEqual(visibleItems(items, {}).map((i) => i.id), [4, 2, 1]);
});

test("visibleItems searches title and description, accent-insensitively", () => {
  assert.deepEqual(visibleItems(items, { query: "MASA" }).map((i) => i.id), [4, 1]);
  assert.deepEqual(visibleItems(items, { query: "calisma" }).map((i) => i.id), [1]);
});

test("visibleItems filters by category", () => {
  assert.deepEqual(visibleItems(items, { category: "Kitap" }).map((i) => i.id), [2]);
});

test("visibleItems sorts by price, items without a price last", () => {
  assert.deepEqual(visibleItems(items, { sort: "price-asc" }).map((i) => i.id), [2, 1, 4]);
  assert.deepEqual(visibleItems(items, { sort: "price-desc" }).map((i) => i.id), [1, 2, 4]);
});

test("formatPrice uses Turkish grouping and the lira sign", () => {
  assert.equal(formatPrice(1500), "1.500 ₺");
  assert.equal(formatPrice(null), "Fiyat sorunuz");
});

test("waLink builds a pre-filled WhatsApp link", () => {
  const url = waLink("+90 551 122 69 45", { id: 12, title: "Masa", price: 1500 });
  assert.ok(url.startsWith("https://wa.me/905511226945?text="));
  assert.equal(
    decodeURIComponent(url.split("text=")[1]),
    "Merhaba, #12 Masa (1.500 ₺) hâlâ satılık mı?"
  );
});

test("waLink without an item sends a general greeting", () => {
  const url = waLink("+90 551 122 69 45");
  assert.equal(decodeURIComponent(url.split("text=")[1]), "Merhaba, eşya satışı hakkında yazıyorum.");
});
