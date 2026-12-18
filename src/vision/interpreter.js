import { PALETTE as C } from "../core/palette.js";

import { sierra, erosionado } from "../core/strokes.js";

import { interpretColor } from "./color-quantization.js";

export function renderQuantization(p, source, strength = 1) {
  source.loadPixels();

  const result = p.createImage(source.width, source.height);

  result.loadPixels();

  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      const i = (y * source.width + x) * 4;

      const color = interpretColor(
        source.pixels[i],
        source.pixels[i + 1],
        source.pixels[i + 2],
        strength,
      );

      result.pixels[i] = color[0];
      result.pixels[i + 1] = color[1];
      result.pixels[i + 2] = color[2];
      result.pixels[i + 3] = 255;
    }
  }

  result.updatePixels();

  p.image(result, 0, 0, p.width, p.height);
}

function sampleColor(source, x, y, strength) {
  const sx = Math.max(0, Math.min(source.width - 1, Math.floor(x)));

  const sy = Math.max(0, Math.min(source.height - 1, Math.floor(y)));

  const i = (sy * source.width + sx) * 4;

  return interpretColor(
    source.pixels[i],
    source.pixels[i + 1],
    source.pixels[i + 2],
    strength,
  );
}

export function renderTerrismo(p, source, edges, options = {}) {
  const {
    seed = 42,
    brushSize = 14,
    threshold = 90,
    paletteStrength = 0.85,
    pressure = 0.65,
    erosion = 0.25,
  } = options;

  p.randomSeed(seed);
  p.noiseSeed(seed);

  source.loadPixels();

  // Capa 1 — Base cromática.
  renderQuantization(p, source, paletteStrength);

  // Capa 2 — Masas y pinceladas orientadas.
  for (let y = 0; y < p.height; y += brushSize) {
    for (let x = 0; x < p.width; x += brushSize) {
      const px = Math.min(p.width - 1, x + p.random(0, brushSize));

      const py = Math.min(p.height - 1, y + p.random(0, brushSize));

      const index = Math.floor(py) * source.width + Math.floor(px);

      const edge = edges.magnitude[index];

      const angle =
        edge > threshold
          ? edges.direction[index]
          : p.noise(px * 0.01, py * 0.01) * Math.PI;

      const rgb = sampleColor(source, px, py, paletteStrength);

      const pigment = p.color(...rgb);

      pigment.setAlpha(p.random(50, 150));

      const detail = p.constrain(edge / 400, 0, 1);

      const adaptiveSize = p.lerp(brushSize * 2.0, brushSize * 0.25, detail);

      const length = adaptiveSize * p.random(0.8, 1.5);

      const thickness = adaptiveSize * pressure * p.random(0.3, 0.8);

      p.push();

      p.translate(px, py);
      p.rotate(angle);

      p.noStroke();
      p.fill(pigment);

      // Masa angular irregular.
      p.quad(
        -length * 0.5,
        -thickness * 0.4,
        length * 0.45,
        -thickness * 0.6,
        length * 0.5,
        thickness * 0.3,
        -length * 0.4,
        thickness * 0.5,
      );

      p.pop();
    }
  }

  // Capa 3 — Gestos terristas estructurales.
  const step = Math.max(6, brushSize * 2);

  for (let y = step; y < p.height - step; y += step) {
    for (let x = step; x < p.width - step; x += step) {
      const index = y * source.width + x;
      const magnitude = edges.magnitude[index];

      if (magnitude < threshold) continue;

      const angle = edges.direction[index];

      const length = brushSize * p.random(0.8, 2.2);

      const dx = Math.cos(angle) * length;
      const dy = Math.sin(angle) * length;

      const rgb = sampleColor(source, x, y, paletteStrength);

      sierra(p, {
        points: [
          [x - dx / 2, y - dy / 2],
          [x, y],
          [x + dx / 2, y + dy / 2],
        ],
        color: p.color(...rgb),
        pressure: pressure * 0.25,
        density: 0.15,
        fragmentation: erosion,
      });
    }
  }

  // Capa 4 — Desgaste superficial.
  const marks = Math.floor(p.width * p.height * erosion * 0.0007);

  for (let i = 0; i < marks; i++) {
    const x = p.random(p.width);
    const y = p.random(p.height);

    erosionado(p, {
      x,
      y,
      length: p.random(4, brushSize),
      pressure: 0.05,
      tension: 0.05,
      density: 0.05,
      color: C.limestone,
      rotation: p.random(-1, 1),
    });
  }
}
