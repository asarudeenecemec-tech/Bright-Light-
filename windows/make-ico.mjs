// Builds windows/icon.ico from the Android launcher PNG icons.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const sources = [
  "android/res/mipmap-mdpi/ic_launcher.png",
  "android/res/mipmap-hdpi/ic_launcher.png",
  "android/res/mipmap-xhdpi/ic_launcher.png",
  "android/res/mipmap-xxhdpi/ic_launcher.png",
  "android/res/mipmap-xxxhdpi/ic_launcher.png",
].map((p) => path.join(root, p));

const images = sources.map((p) => fs.readFileSync(p));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);

const entries = [];
let offset = 6 + 16 * images.length;
for (const img of images) {
  const width = img.readUInt32BE(16);
  const height = img.readUInt32BE(20);
  const entry = Buffer.alloc(16);
  entry.writeUInt8(width >= 256 ? 0 : width, 0);
  entry.writeUInt8(height >= 256 ? 0 : height, 1);
  entry.writeUInt8(0, 2);
  entry.writeUInt8(0, 3);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(img.length, 8);
  entry.writeUInt32LE(offset, 12);
  entries.push(entry);
  offset += img.length;
}

fs.writeFileSync(path.join(here, "icon.ico"), Buffer.concat([header, ...entries, ...images]));
console.log("icon.ico written with", images.length, "sizes");
