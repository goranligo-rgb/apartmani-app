// Jednokratna optimizacija slika za javnu stranicu (sharp).
//  - public/images/hero1-4.jpg -> hero1-4.webp (širina 1920, q75). Originali ostaju.
//  - public/vodic/dekor/pergola_skica.png -> paletni PNG, iste dimenzije.
// Pokretanje: node scripts/optimize-hero.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const kb = (n) => `${Math.round(n / 1024)} KB`;

for (const n of ["hero1", "hero2", "hero3", "hero4"]) {
  const src = path.resolve(`public/images/${n}.jpg`);
  const dst = path.resolve(`public/images/${n}.webp`);
  const info = await sharp(src)
    .rotate()
    .resize({ width: 1920, withoutEnlargement: true })
    .webp({ quality: 75 })
    .toFile(dst);
  console.log(`${n}: ${kb(fs.statSync(src).size)} -> ${kb(info.size)} (${info.width}x${info.height})`);
}

const pergola = path.resolve("public/vodic/dekor/pergola_skica.png");
const prije = fs.statSync(pergola).size;
const buf = await sharp(pergola)
  .png({ palette: true, quality: 80, compressionLevel: 9, effort: 10 })
  .toBuffer({ resolveWithObject: true });
fs.writeFileSync(pergola, buf.data);
console.log(`pergola_skica.png: ${kb(prije)} -> ${kb(buf.data.length)} (${buf.info.width}x${buf.info.height})`);
