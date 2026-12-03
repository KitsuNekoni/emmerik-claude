// Renders the header images once, so the skill itself needs no image library:
// assets-src/favicon.svg -> logo.png, and the pastel band along the top of every page -> band.png.
// The only script that uses sharp (a devDependency).
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { ASSETS, ROOT } from './paths.mjs';

const logo = await sharp(await readFile(path.join(ROOT, 'assets-src/favicon.svg')), { density: 600 })
    .resize(256, 256).png().toBuffer();
await writeFile(path.join(ASSETS, 'logo.png'), logo);

// The site's wash gradient with the ambient colour blobs (assets/site.css on vanemmerik.net).
const W = 2480, H = 90;
const bandSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#F4E6EF"/><stop offset=".5" stop-color="#E9ECF8"/><stop offset="1" stop-color="#E1F2EC"/></linearGradient>
    <filter id="b"><feGaussianBlur stdDeviation="40"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <g filter="url(#b)" opacity=".75">
    <ellipse cx="260" cy="30" rx="420" ry="70" fill="#f6c4de"/>
    <ellipse cx="900" cy="70" rx="380" ry="60" fill="#c8c4f8"/>
    <ellipse cx="1500" cy="20" rx="420" ry="70" fill="#ffd2ba"/>
    <ellipse cx="2050" cy="70" rx="360" ry="60" fill="#b0e8d2"/>
    <ellipse cx="2450" cy="20" rx="260" ry="60" fill="#bae0f8"/>
  </g>
</svg>`;
await writeFile(path.join(ASSETS, 'band.png'), await sharp(Buffer.from(bandSvg)).png().toBuffer());
console.log('Rendered logo.png and band.png');
