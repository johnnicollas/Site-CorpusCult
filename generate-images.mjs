// Gera todas as fotos do site em img/site/ a partir dos originais em img/.
// Uso: npm run images
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const SRC = 'img';
const OUT = 'img/site';
await mkdir(OUT, { recursive: true });

const webp = (img, name, quality) => img.webp({ quality, effort: 4 }).toFile(`${OUT}/${name}.webp`);

// Miniatura de 32px: ampliada e desfocada no CSS, vira a luz ambiente da foto.
const luz = (buffer, name) =>
  sharp(buffer).resize(32, 32, { fit: 'cover' }).modulate({ saturation: 1.3 }).webp({ quality: 60 })
    .toFile(`${OUT}/${name}-luz.webp`);

/* ---------- Estúdio ----------
   O original foi salvo com um véu preto por cima (o ponto mais claro é 167/255).
   O ganho devolve a luz das lâmpadas. */
async function estudio() {
  const acesa = await sharp(`${SRC}/hero-bg.jpg`)
    .linear(1.62, -6).modulate({ saturation: 1.08 }).toColourspace('srgb')
    .raw().toBuffer({ resolveWithObject: true });
  const foto = () => sharp(acesa.data, { raw: acesa.info });
  const corte = (left, top, width, height) => foto().extract({ left, top, width, height });

  await Promise.all([
    webp(foto().resize(2400), 'sala-2400', 66),
    webp(foto().resize(1440), 'sala-1440', 68),
    webp(corte(1500, 0, 1620, 3024).resize(1080), 'sala-retrato', 66),
    webp(corte(0, 420, 2560, 1700).resize(2200), 'mural', 66),
    webp(corte(120, 420, 1500, 2400).resize(1000), 'mural-retrato', 64),
    webp(corte(2000, 560, 2032, 2100).resize(1800), 'sofa', 66),
  ]);
}

/* ---------- Retratos ----------
   Quatro fotos vieram recortadas em círculo. Os cantos são refeitos esticando
   o fundo da própria foto para fora da borda; dentro do círculo nada muda. */
async function completarCantos(file, { cx, cy, r }) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const borda = r - 5;
  const fundo = Buffer.from(data);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
      if (d <= borda) continue;
      const k = (borda - (d - borda) * 0.4) / d;
      const sx = Math.min(w - 1, Math.max(0, Math.round(cx + dx * k)));
      const sy = Math.min(h - 1, Math.max(0, Math.round(cy + dy * k)));
      for (let c = 0; c < 3; c++) fundo[(y * w + x) * 3 + c] = data[(sy * w + sx) * 3 + c];
    }
  }

  const raw = { raw: { width: w, height: h, channels: 3 } };
  const suave = await sharp(fundo, raw).blur(5).raw().toBuffer();
  const final = Buffer.from(fundo);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - cx, y - cy);
      const t = Math.min(1, Math.max(0, (d - borda) / 24));
      for (let c = 0; c < 3; c++) {
        const i = (y * w + x) * 3 + c;
        final[i] = Math.round(fundo[i] * (1 - t) + suave[i] * t);
      }
    }
  }
  return sharp(final, raw).png().toBuffer();
}

// Foto estreita demais para o corte quadrado: continua o ambiente para a
// esquerda, desfocado, até a foto ficar quadrada. A pessoa não muda.
// `parede` é a faixa de parede lisa (a cor vem de um trecho sem a planta) e
// `ombro` é a altura em que a manga encontra a borda: dali para fora ela desce.
async function alargarParede(file, { lado, parede, ombro }) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const falta = lado - w;
  const media = (y, x0, x1, c) => {
    let soma = 0;
    for (let x = x0; x < x1; x++) soma += data[(y * w + x) * 3 + c];
    return soma / (x1 - x0);
  };

  const fundo = Buffer.alloc(lado * lado * 3);
  for (let y = 0; y < lado; y++) {
    const lisa = y >= parede[0] && y < parede[1];
    for (let x = 0; x < falta + 64; x++) {
      const origem = y < ombro ? y : Math.max(ombro, Math.round(y - Math.max(0, falta - x) * 0.6));
      for (let c = 0; c < 3; c++)
        fundo[(y * lado + x) * 3 + c] = lisa ? media(y, 80, 140, c) : media(origem, 0, 6, c);
    }
  }

  const raw = { raw: { width: lado, height: lado, channels: 3 } };
  const suave = await sharp(fundo, raw).blur(8).raw().toBuffer();
  const final = Buffer.alloc(fundo.length);
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const t = Math.min(1, Math.max(0, (x - falta) / 48)); // 0 = fundo refeito, 1 = foto
      for (let c = 0; c < 3; c++) {
        const i = (y * lado + x) * 3 + c;
        const foto = t > 0 ? data[(y * w + x - falta) * 3 + c] : 0;
        final[i] = Math.round(suave[i] * (1 - t) + foto * t);
      }
    }
  }
  return sharp(final, raw).png().toBuffer();
}

const RETRATOS = [
  { nome: 'sandro', file: 'foto-sandro.jpg' },
  { nome: 'laura', file: 'foto-laura.jpeg' },
  { nome: 'yanci', file: 'foto-yanci.jpeg', circulo: { cx: 269.5, cy: 270, r: 273 } },
  { nome: 'gabriel', file: 'foto-gabriel.jpeg', circulo: { cx: 279.5, cy: 280.5, r: 272.5 } },
  { nome: 'erik', file: 'foto-erickson.jpeg', circulo: { cx: 280, cy: 280, r: 272 } },
  { nome: 'juliana', file: 'foto-juliana.jpeg', circulo: { cx: 264, cy: 268, r: 272.5 } },
  { nome: 'alex', file: 'foto-alex.jpg', ambiente: { lado: 1040, parede: [56, 540], ombro: 800 } },
];

async function retrato({ nome, file, circulo, ambiente }) {
  let origem = `${SRC}/${file}`;
  if (circulo) origem = await completarCantos(origem, circulo);
  if (ambiente) origem = await alargarParede(origem, ambiente);
  const quadrado = await sharp(origem)
    .resize(960, 960, { fit: 'cover', position: 'top', kernel: 'lanczos3' })
    .sharpen({ sigma: 1.1, m1: 0.4, m2: 1.6 }).png().toBuffer();
  await Promise.all([webp(sharp(quadrado), nome, 74), luz(quadrado, nome)]);
}

/* ---------- Tatuagens ----------
   As três primeiras são capturas do Instagram: remove os ícones do aplicativo
   preenchendo só aquele ponto com as cores em volta. */
async function apagar(file, manchas) {
  const { data, info } = await sharp(file).flatten({ background: '#000' }).removeAlpha()
    .raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;

  for (const { x: mx, y: my, rx, ry = rx } of manchas) {
    const pontos = [];
    for (let y = Math.max(1, my - ry); y <= Math.min(h - 2, my + ry); y++)
      for (let x = Math.max(1, mx - rx); x <= Math.min(w - 2, mx + rx); x++)
        if (((x - mx) / rx) ** 2 + ((y - my) / ry) ** 2 <= 1)
          for (let c = 0; c < 3; c++) pontos.push((y * w + x) * 3 + c);

    const campo = Float32Array.from(data);
    const linha = w * 3;
    for (let n = 0; n < 900; n++)
      for (const i of pontos)
        campo[i] = (campo[i - 3] + campo[i + 3] + campo[i - linha] + campo[i + linha]) / 4;
    for (const i of pontos) data[i] = Math.round(campo[i]);
  }
  return sharp(data, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
}

const TATUAGENS = [
  { nome: 'cristo', file: 'post1.png', manchas: [{ x: 19, y: 570, rx: 20 }], corte: { left: 0, top: 5, width: 584, height: 584 } },
  { nome: 'coruja', file: 'post2.jpg', manchas: [{ x: 55, y: 967, rx: 32 }] },
  { nome: 'maria', file: 'post3.jpg', manchas: [{ x: 54, y: 976, rx: 32 }, { x: 766, y: 49, rx: 46, ry: 36 }] },
  { nome: 'gatos', file: 'post4.jpg' },
  { nome: 'tigre', file: 'post5.jpg' },
  { nome: 'mao', file: 'post6.jpg' },
];

async function tatuagem({ nome, file, manchas, corte }) {
  let img = manchas
    ? await apagar(`${SRC}/${file}`, manchas)
    : await sharp(`${SRC}/${file}`).resize({ width: 1080, withoutEnlargement: true }).png().toBuffer();
  if (corte) img = await sharp(img).extract(corte).resize(876, 876, { kernel: 'lanczos3' }).sharpen({ sigma: 0.8 }).png().toBuffer();
  await Promise.all([webp(sharp(img), nome, 80), luz(img, nome)]);
}

/* ---------- Marca: só o "C" do selo, em branco ---------- */
async function marca() {
  const c = await sharp(`${SRC}/logo-icon-black.png`)
    .extract({ left: 280, top: 280, width: 520, height: 520 }).png().toBuffer();
  const branco = sharp(c).trim().negate({ alpha: false });
  await branco.resize({ height: 96 }).webp({ lossless: true }).toFile(`${OUT}/marca-c.webp`);
  await sharp(`${SRC}/logo-icon-black.png`).negate({ alpha: false }).resize(480)
    .webp({ quality: 90 }).toFile(`${OUT}/selo.webp`);
}

await Promise.all([estudio(), marca(), ...RETRATOS.map(retrato), ...TATUAGENS.map(tatuagem)]);
console.log(`Imagens geradas em ${OUT}/`);
