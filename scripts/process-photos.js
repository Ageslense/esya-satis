// Usage: npm run photos -- "C:\Users\Gunduz\Desktop\satis-fotolar"
// For each photo in the folder not processed before: assign the next id, write
// photos/<id>.jpg (1600px) and photos/thumb/<id>.jpg (600px). Metadata (GPS!)
// is dropped: sharp writes none unless asked. Originals are never touched.
// processed.json is keyed by a hash of the file's bytes: a renamed photo is not
// added twice, a reused file name (IMG_0001 after a reset) is not skipped, and
// the public repo never shows the original file names.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const ledgerPath = path.join(root, "processed.json");
const SIZES = [
  { dir: "photos", size: 1600, fit: "inside", quality: 78 },
  { dir: "photos/thumb", size: 600, fit: "cover", quality: 72 },
];

const src = process.argv[2];
if (!src || !fs.existsSync(src)) {
  console.error(`Folder not found: ${src ?? "(none given)"}`);
  process.exit(1);
}

const ledger = fs.existsSync(ledgerPath) ? JSON.parse(fs.readFileSync(ledgerPath, "utf8")) : {};
const saveLedger = () => fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n");
let nextId = Math.max(0, ...Object.values(ledger)) + 1;
for (const { dir } of SIZES) fs.mkdirSync(path.join(root, dir), { recursive: true });

const files = fs
  .readdirSync(src)
  .filter((f) => /\.(jpe?g|png|webp|heic|heif)$/i.test(f))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

const added = [];
const failed = [];
let skipped = 0;
for (const file of files) {
  const full = path.join(src, file);
  const hash = crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex").slice(0, 16);
  if (hash in ledger) { skipped++; continue; }
  const id = nextId;
  try {
    for (const { dir, size, fit, quality } of SIZES) {
      await sharp(full)
        .rotate() // apply EXIF orientation; EXIF itself is not written out
        .resize({ width: size, height: size, fit, withoutEnlargement: fit === "inside" })
        .jpeg({ quality, mozjpeg: true })
        .toFile(path.join(root, dir, `${id}.jpg`));
    }
    ledger[hash] = id;
    saveLedger(); // after every photo, so a crash midway loses nothing
    nextId++;
    added.push({ id, file });
  } catch (err) {
    failed.push({ file, reason: err.message.split("\n")[0] });
  }
}

console.log(`New: ${added.length}, already done: ${skipped}, failed: ${failed.length}`);
for (const { id, file } of added) console.log(`  #${id}  photos/${id}.jpg  ← ${file}`);
for (const { file, reason } of failed) console.log(`  FAILED ${file}: ${reason}`);
if (failed.some((f) => /heic|heif/i.test(f.file))) {
  console.log("HEIC files can't be read: set the phone camera to 'Most Compatible' (JPEG) or convert them first.");
}
