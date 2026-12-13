// Compress every photo in public/assets/photos to ≤ 300 KB JPEG.
// Originals are backed up once to .photos-original/ (git-ignored).
//
//   npm run optimize-photos
//
// PNG / WEBP / JPEG inputs become "<name>.jpg". Point personal.ts at the .jpg names.
import { readdir, mkdir, copyFile, stat, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const DIR = path.join(ROOT, "public", "assets", "photos");
const BACKUP = path.join(ROOT, ".photos-original");
const MAX_BYTES = 300 * 1024;
const MAX_EDGE = 1600;
const EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);

await mkdir(BACKUP, { recursive: true });
const files = (await readdir(DIR)).filter((f) => EXT.has(path.extname(f).toLowerCase()));
if (files.length === 0) {
  console.log("No photos found in public/assets/photos.");
  process.exit(0);
}

let total = 0;
for (const file of files) {
  const src = path.join(DIR, file);
  const backup = path.join(BACKUP, file);
  if (!existsSync(backup)) await copyFile(src, backup);

  const outName = path.basename(file, path.extname(file)) + ".jpg";
  const out = path.join(DIR, outName);

  let edge = MAX_EDGE;
  let quality = 82;
  let buf;
  for (;;) {
    buf = await sharp(backup)
      .rotate() // respect EXIF orientation
      .resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();
    if (buf.length <= MAX_BYTES || (quality <= 50 && edge <= 900)) break;
    if (quality > 60) quality -= 8;
    else edge = Math.round(edge * 0.85);
  }

  await writeFile(out, buf);
  if (outName !== file) await rm(src);
  const before = (await stat(backup)).size;
  total += buf.length;
  console.log(`${file.padEnd(28)} ${(before / 1024).toFixed(0).padStart(6)} KB → ${outName} ${(buf.length / 1024).toFixed(0)} KB`);
}
console.log(`\nDone. ${files.length} photos, ${(total / 1024 / 1024).toFixed(2)} MB total.`);
