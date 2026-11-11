// Gera os favicons do site a partir de img/logo-icon-black.png.
// Uso: npm run favicons
import sharp from 'sharp';
import pngToIco from 'png-to-ico';
import { writeFile } from 'node:fs/promises';

const SOURCE = 'img/logo-icon-black.png';
const BG = '#0d0d0d';
const RING = '#22c55e';
const MASTER = 512;         // renderiza grande e reduz para cada tamanho
const RING_RATIO = 0.05;    // espessura do anel em relação à largura
const LOGO_RATIO = 0.68;    // tamanho do "C" em relação ao quadro

// 1. Recorta só o "C" central, apara as sobras transparentes e deixa branco.
async function buildLetter(boxSize) {
  const cropped = await sharp(SOURCE)
    .extract({ left: 280, top: 280, width: 520, height: 520 })
    .png()
    .toBuffer();

  return sharp(cropped)
    .trim()                       // remove a margem transparente para centralizar de verdade
    .negate({ alpha: false })     // preto -> branco, mantém o alpha
    .resize(boxSize, boxSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

// 2. Monta o ícone mestre: círculo escuro + anel verde + "C" branco.
async function buildMaster() {
  const ring = MASTER * RING_RATIO;
  const r = MASTER / 2 - ring / 2;
  const circle = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${MASTER}" height="${MASTER}">
      <circle cx="${MASTER / 2}" cy="${MASTER / 2}" r="${r}"
              fill="${BG}" stroke="${RING}" stroke-width="${ring}"/>
    </svg>`);

  const logoSize = Math.round(MASTER * LOGO_RATIO);
  const letter = await buildLetter(logoSize);

  return sharp(circle)
    .composite([{ input: letter, gravity: 'center' }])
    .png()
    .toBuffer();
}

const master = await buildMaster();
const png = (size) => sharp(master).resize(size, size).png().toBuffer();

await writeFile('favicon-32x32.png', await png(32));
await writeFile('favicon-192x192.png', await png(192));
await writeFile(
  'apple-touch-icon.png',
  await sharp(master).resize(180, 180).flatten({ background: BG }).png().toBuffer()
);
await writeFile('favicon.ico', await pngToIco([await png(16), await png(32), await png(48)]));

console.log('Favicons gerados: favicon.ico, favicon-32x32.png, favicon-192x192.png, apple-touch-icon.png');
