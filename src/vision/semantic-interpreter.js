import { interpretColor } from "./color-quantization.js";
import { sampleDepth } from "./ai-depth.js";

import { createBrushInstruction } from "../grammar/grammar.js";

import {
  sierra,
  sedimentario,
  espinoso,
  erosionado,
  viento,
  acero,
} from "../core/strokes.js";

import { emotionalColor } from "../grammar/emotional-color.js";

const STROKES = {
  sierra,
  sedimentario,
  espinoso,
  erosionado,
  viento,
  acero,
};

const maskCache = new WeakMap();

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function sampleColor(source, x, y, strength) {
  const sx = clamp(Math.floor(x), 0, source.width - 1);

  const sy = clamp(Math.floor(y), 0, source.height - 1);

  const i = (sy * source.width + sx) * 4;

  return interpretColor(
    source.pixels[i],
    source.pixels[i + 1],
    source.pixels[i + 2],
    strength,
  );
}

// ========================================
// REGION MASKS
// ========================================

function createRegionMasks(segmentation) {
  if (maskCache.has(segmentation)) {
    return maskCache.get(segmentation);
  }

  const { width, height, labels } = segmentation;
  const masks = new Map();

  // Agrupar píxeles consecutivos de cada región
  // en segmentos horizontales.
  for (let y = 0; y < height; y++) {
    let x = 0;

    while (x < width) {
      const region = labels[y * width + x];
      const start = x;

      x++;

      while (x < width && labels[y * width + x] === region) {
        x++;
      }

      if (!masks.has(region)) {
        masks.set(region, new Path2D());
      }

      masks.get(region).rect(start, y, x - start, 1);
    }
  }

  maskCache.set(segmentation, masks);

  return masks;
}

// ========================================
// PIGMENT INTERPRETATION
// ========================================

function createPigment(p, instruction) {
  const { rgb, warmth, contrast, opacity } = instruction;

  const tonalVariation = p.random(-24, 24) * contrast;

  const r = clamp(rgb[0] + tonalVariation + warmth * 35, 0, 255);

  const g = clamp(rgb[1] + tonalVariation + warmth * 8, 0, 255);

  const b = clamp(rgb[2] + tonalVariation - warmth * 25, 0, 255);

  return p.color(r, g, b, opacity * 255);
}

// ========================================
// BRUSH EXECUTION
// ========================================

function executeInstruction(p, instruction) {
  const { type, x, y, length, pressure, tension, density, erosion, rotation } =
    instruction;

  const color = createPigment(p, instruction);

  const dx = Math.cos(rotation) * length;
  const dy = Math.sin(rotation) * length;

  if (type === "sierra") {
    const fracture = length * tension * 0.12;

    const nx = -Math.sin(rotation);
    const ny = Math.cos(rotation);

    sierra(p, {
      points: [
        [x - dx / 2, y - dy / 2],

        [x + nx * fracture, y + ny * fracture],

        [x + dx / 2, y + dy / 2],
      ],
      color,
      pressure: pressure * 0.3,
      density,
      fragmentation: erosion,
    });

    return;
  }

  const fn = STROKES[type];

  if (!fn) return;

  fn(p, {
    x: x - dx / 2,
    y: y - dy / 2,
    length,
    pressure,
    tension,
    density,
    rotation,
    color,
    fragmentation: erosion,
  });
}

function renderEmotionalBase(p, source, paletteStrength, emotion) {
  source.loadPixels();

  const result = p.createImage(source.width, source.height);

  result.loadPixels();

  for (let i = 0; i < source.pixels.length; i += 4) {
    const pigment = interpretColor(
      source.pixels[i],
      source.pixels[i + 1],
      source.pixels[i + 2],
      paletteStrength,
    );

    const color = emotionalColor(pigment, emotion);

    result.pixels[i] = color[0];
    result.pixels[i + 1] = color[1];
    result.pixels[i + 2] = color[2];
    result.pixels[i + 3] = 255;
  }

  result.updatePixels();

  p.image(result, 0, 0, p.width, p.height);
}

// ========================================
// SEMANTIC PAINTING
// ========================================

export function renderSemanticTerrismo(
  p,
  source,
  edges,
  segmentation,
  depthMap,
  options = {},
) {
  const {
    seed = 42,
    brushSize = 14,
    threshold = 90,
    paletteStrength = 0.85,
    pressure = 0.65,
    erosion = 0.25,
    emotion = "neutral",
  } = options;

  p.randomSeed(seed);
  p.noiseSeed(seed);

  // 1. Conservar anatomía, luz y volumen.
  renderEmotionalBase(p, source, paletteStrength, emotion);

  if (!segmentation || !edges) return;

  source.loadPixels();

  // 2. Construir máscaras regionales.
  const masks = createRegionMasks(segmentation);

  // 3. Generar instrucciones pictóricas.
  const instructionsByRegion = new Map();

  // Una cuadrícula suficientemente fina
  // para preservar los detalles.
  const step = Math.max(3, Math.round(brushSize * 0.65));

  for (let y = 0; y < p.height; y += step) {
    for (let x = 0; x < p.width; x += step) {
      const px = clamp(x + p.random(0, step), 0, p.width - 1);

      const py = clamp(y + p.random(0, step), 0, p.height - 1);

      const index = Math.floor(py) * source.width + Math.floor(px);

      const region = segmentation.labels[index] ?? "other";

      const edge = edges.magnitude[index] || 0;
      const angle = edges.direction[index] || 0;

      const proximity = depthMap
        ? sampleDepth(depthMap, px, py, p.width, p.height, false)
        : 0.5;

      const rgb = emotionalColor(
        sampleColor(source, px, py, paletteStrength),
        emotion,
      );

      const instruction = createBrushInstruction(
        p,
        {
          x: px,
          y: py,
          region,
          proximity,
          edge,
          angle,
          rgb,
        },
        {
          emotion,
          brushSize,
          pressure,
          erosion,
        },
      );

      // Reducir los gestos en regiones
      // con poca información estructural.
      const probability =
        edge > threshold
          ? instruction.probability
          : instruction.probability * 0.65;

      if (p.random() > probability) {
        continue;
      }

      if (!instructionsByRegion.has(region)) {
        instructionsByRegion.set(region, []);
      }

      instructionsByRegion.get(region).push(instruction);
    }
  }

  // 4. Pintar cada región dentro de su máscara.
  const ctx = p.drawingContext;

  for (const [region, instructions] of instructionsByRegion) {
    const mask = masks.get(region);

    if (!mask) continue;

    p.push();
    ctx.save();

    try {
      ctx.clip(mask);

      for (const instruction of instructions) {
        executeInstruction(p, instruction);
      }
    } finally {
      ctx.restore();
      p.pop();
    }
  }
}
