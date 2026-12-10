// Usage: npm run photos -- "C:\Users\Gunduz\Desktop\satis-fotolar"
// For each photo in the folder not processed before: assign the next id, write
// photos/<id>.jpg (1600px) and photos/thumb/<id>.jpg (600px). Metadata (GPS!)
// is dropped: sharp writes none unless asked. Originals are never touched.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const ledgerPath = path.join(root, "processed.json");
const src = process.argv[2];
if (!src || !fs.existsSync(src)) {
  console.error(`Folder not found: ${src ?? "(none given)"}`);
  process.exit(1);
}

const ledger = fs.existsSync(ledgerPath) ? JSON.parse(fs.readFileSync(ledgerPath, "utf8")) : {};
let nextId = Math.max(0, ...Object.values(ledger)) + 1;
fs.mkdirSync(path.join(root, "photos", "thumb"), { recursive: true });

const files = fs
  .readdirSync(src)
  .filter((f) => /\.(jpe?g|png|webp|heic|heif)$/i.test(f))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

const added = [];
const failed = [];
for (const file of files) {
  if (file in ledger) continue;
  const id = nextId;
  try {
    const input = () => sharp(path.join(src, file)).rotate(); // apply EXIF orientation, then drop EXIF
    await input().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 78, mozjpeg: true }).toFile(path.join(root, "photos", `${id}.jpg`));
    await input().resize({ width: 600, height: 600, fit: "cover" })
      .jpeg({ quality: 72, mozjpeg: true }).toFile(path.join(root, "photos", "thumb", `${id}.jpg`));
    ledger[file] = id;
    nextId++;
    added.push({ id, file });
  } catch (err) {
    failed.push({ file, reason: err.message.split("\n")[0] });
  }
}

fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n");

console.log(`New: ${added.length}, already done: ${files.length - added.length - failed.length}, failed: ${failed.length}`);
for (const { id, file } of added) console.log(`  #${id}  photos/${id}.jpg  ← ${file}`);
for (const { file, reason } of failed) console.log(`  FAILED ${file}: ${reason}`);
if (failed.some((f) => /heic|heif/i.test(f.file))) {
  console.log("HEIC files can't be read: set the phone camera to 'Most Compatible' (JPEG) or convert them first.");
}
