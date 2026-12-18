import { PALETTE as C } from "../core/palette.js";
import { interpretColor } from "./color-quantization.js";
import { emotionalColor } from "../grammar/emotional-color.js";
import { createBrushInstruction } from "../grammar/grammar.js";
import { sampleDepth } from "./ai-depth.js";

const maskCache = new WeakMap();

const clamp = (v, min = 0, max = 255) => Math.max(min, Math.min(max, v));

// ========================================
// 01 — SEMANTIC MASKS
// ========================================

function createMasks(segmentation) {
  if (maskCache.has(segmentation)) {
    return maskCache.get(segmentation);
  }

  const { width, height, labels } = segmentation;
  const masks = new Map();

  for (let y = 0; y < height; y++) {
    let x = 0;

    while (x < width) {
      const start = x;
      const region = labels[y * width + x];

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
// 02 — REFERENCE PIGMENTS
// ========================================

function createPigmentReference(source, settings) {
  source.loadPixels();

  const result = new Uint8ClampedArray(source.width * source.height * 3);

  for (let i = 0; i < source.width * source.height; i++) {
    const j = i * 4;

    const pigment = interpretColor(
      source.pixels[j],
      source.pixels[j + 1],
      source.pixels[j + 2],
      settings.paletteStrength,
    );

    const rgb = emotionalColor(pigment, settings.emotion);

    result.set(rgb, i * 3);
  }

  return result;
}

function readColor(reference, index) {
  const i = index * 3;

  return [reference[i], reference[i + 1], reference[i + 2]];
}

// Promediar colores sin mezclar objetos
// pertenecientes a diferentes regiones.

function samplePigment(reference, segmentation, x, y, radius) {
  const { width, height, labels } = segmentation;

  const cx = clamp(Math.floor(x), 0, width - 1);
  const cy = clamp(Math.floor(y), 0, height - 1);

  const region = labels[cy * width + cx];

  const sum = [0, 0, 0];
  let count = 0;

  const step = Math.max(1, Math.round(radius / 2));

  for (let dy = -radius; dy <= radius; dy += step) {
    for (let dx = -radius; dx <= radius; dx += step) {
      const sx = clamp(cx + dx, 0, width - 1);
      const sy = clamp(cy + dy, 0, height - 1);

      const index = sy * width + sx;

      if (labels[index] !== region) continue;

      const color = readColor(reference, index);

      sum[0] += color[0];
      sum[1] += color[1];
      sum[2] += color[2];

      count++;
    }
  }

  if (!count) {
    return readColor(reference, cy * width + cx);
  }

  return sum.map((v) => Math.round(v / count));
}

function cssColor(rgb, opacity = 1) {
  const [r, g, b] = rgb.map((v) => Math.round(clamp(v)));

  return `rgba(${r}, ${g}, ${b}, ${clamp(opacity, 0, 1)})`;
}

// ========================================
// 03 — UNDERPAINTING
// Grandes masas de pigmento.
// ========================================

function renderUnderpainting(p, reference, segmentation, masks, size) {
  const ctx = p.drawingContext;
  const { width, height, labels } = segmentation;

  p.background(C.limestone);

  const cellsByRegion = new Map();

  for (let y = 0; y < height; y += size) {
    for (let x = 0; x < width; x += size) {
      const averages = new Map();

      const endX = Math.min(width, x + size);
      const endY = Math.min(height, y + size);

      for (let sy = y; sy < endY; sy++) {
        for (let sx = x; sx < endX; sx++) {
          const index = sy * width + sx;
          const region = labels[index];

          if (!averages.has(region)) {
            averages.set(region, {
              sum: [0, 0, 0],
              count: 0,
            });
          }

          const average = averages.get(region);
          const rgb = readColor(reference, index);

          average.sum[0] += rgb[0];
          average.sum[1] += rgb[1];
          average.sum[2] += rgb[2];
          average.count++;
        }
      }

      for (const [region, average] of averages) {
        if (!cellsByRegion.has(region)) {
          cellsByRegion.set(region, []);
        }

        cellsByRegion.get(region).push({
          x,
          y,
          rgb: average.sum.map((v) => v / average.count),
        });
      }
    }
  }

  for (const [region, cells] of cellsByRegion) {
    const mask = masks.get(region);

    if (!mask) continue;

    ctx.save();

    try {
      ctx.clip(mask);

      for (const cell of cells) {
        ctx.fillStyle = cssColor(cell.rgb);

        ctx.fillRect(cell.x, cell.y, size, size);
      }
    } finally {
      ctx.restore();
    }
  }
}

// ========================================
// 04 — MATERIAL BRUSH
// Pincelada angular con pigmento y cerdas.
// ========================================

function paintBrush(p, instruction, scale) {
  const ctx = p.drawingContext;

  const { x, y, rgb, rotation, pressure, erosion, tension, type } = instruction;

  const length = Math.max(2, instruction.length * p.random(0.8, 1.3));

  const thickness = Math.max(1, scale * (0.25 + pressure * 0.9));

  const half = length / 2;
  const bend = thickness * tension * 0.4;

  ctx.save();

  try {
    ctx.translate(x, y);
    ctx.rotate(rotation);

    ctx.fillStyle = cssColor(rgb, p.random(0.7, 0.98));

    ctx.beginPath();

    // Diferentes anatomías pictóricas.
    if (type === "viento") {
      ctx.moveTo(-half, 0);

      ctx.bezierCurveTo(
        -half * 0.3,
        -thickness,
        half * 0.3,
        thickness * 0.2,
        half,
        -thickness * 0.15,
      );

      ctx.bezierCurveTo(
        half * 0.2,
        thickness,
        -half * 0.3,
        thickness * 0.5,
        -half,
        0,
      );
    } else if (type === "acero") {
      ctx.moveTo(-half, -thickness * 0.5);
      ctx.lineTo(half, -thickness * 0.45);
      ctx.lineTo(half, thickness * 0.45);
      ctx.lineTo(-half, thickness * 0.5);
    } else {
      ctx.moveTo(-half, -thickness * 0.2);

      ctx.lineTo(-half * 0.35, -thickness * 0.6);

      ctx.lineTo(half * 0.15, -thickness * 0.3 + bend);

      ctx.lineTo(half, -thickness * p.random(0.15, 0.5));

      ctx.lineTo(half * 0.85, thickness * 0.35);

      ctx.lineTo(0, thickness * 0.5 - bend);

      ctx.lineTo(-half * 0.7, thickness * 0.3);
    }

    ctx.closePath();
    ctx.fill();

    // Cerdas y variaciones del pigmento.
    const bristles = Math.min(40, Math.ceil(thickness * 2));

    for (let i = 0; i < bristles; i++) {
      if (p.random() < erosion * 0.5) continue;

      const offset = p.random(-thickness * 0.5, thickness * 0.5);

      const variation = p.random(-22, 22);

      const tone = rgb.map((v) => clamp(v + variation));

      ctx.strokeStyle = cssColor(tone, p.random(0.15, 0.6));

      ctx.lineWidth = p.random(0.4, 1.3);

      ctx.beginPath();

      ctx.moveTo(p.random(-half, -half * 0.4), offset);

      ctx.lineTo(p.random(half * 0.3, half), offset + p.random(-1.5, 1.5));

      ctx.stroke();
    }

    // Espinas y ramificaciones.
    if (type === "espinoso") {
      ctx.strokeStyle = cssColor(rgb, 0.65);
      ctx.lineWidth = Math.max(0.5, thickness * 0.12);

      for (let i = 0; i < 3; i++) {
        const bx = p.random(-half, half);

        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + length * 0.15, thickness * p.random(-1.5, 1.5));

        ctx.stroke();
      }
    }

    // Estratificación.
    if (type === "sedimentario") {
      ctx.strokeStyle = cssColor(
        rgb.map((v) => v + 18),
        0.4,
      );

      ctx.lineWidth = 0.8;

      for (let i = 1; i <= 3; i++) {
        const offset = (thickness * i) / 5;

        ctx.beginPath();
        ctx.moveTo(-half, offset);
        ctx.lineTo(half * 0.8, offset - 1);
        ctx.stroke();
      }
    }

    // Desgaste superficial.
    if (type === "erosionado" || erosion > 0.15) {
      const particles = Math.floor(length * erosion);

      for (let i = 0; i < particles; i++) {
        ctx.fillStyle = cssColor(
          rgb.map((v) => v + p.random(-18, 30)),
          p.random(0.2, 0.65),
        );

        ctx.fillRect(
          p.random(-half, half),
          p.random(-thickness, thickness),
          p.random(0.5, 2.5),
          p.random(0.5, 1.5),
        );
      }
    }
  } finally {
    ctx.restore();
  }
}

// ========================================
// 05 — COLOR ERROR
// Diferencia entre la pintura y la referencia.
// ========================================

function colorError(painted, target, index) {
  const i = index * 4;

  const dr = painted[i] - target[0];
  const dg = painted[i + 1] - target[1];
  const db = painted[i + 2] - target[2];

  return Math.sqrt((dr * dr + dg * dg + db * db) / 3);
}

// ========================================
// 06 — PAINTING PASS
// Una escala de construcción pictórica.
// ========================================

function renderPass(
  p,
  reference,
  edges,
  segmentation,
  depthMap,
  masks,
  settings,
  pass,
) {
  const ctx = p.drawingContext;
  const { width, height, labels } = segmentation;

  // Fotografía del estado actual de la pintura.
  // Se actualiza una vez por pasada.
  const painted = ctx.getImageData(0, 0, width, height).data;

  const instructionsByRegion = new Map();

  const step = Math.max(2, Math.round(pass.size * 0.65));

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const px = clamp(Math.floor(x + p.random(step)), 0, width - 1);

      const py = clamp(Math.floor(y + p.random(step)), 0, height - 1);

      const index = py * width + px;
      const region = labels[index] ?? "other";

      const edge = edges.magnitude[index] || 0;
      const angle = edges.direction[index] || 0;

      const proximity = depthMap
        ? sampleDepth(depthMap, px, py, width, height, false)
        : 0.5;

      const rgb = samplePigment(
        reference,
        segmentation,
        px,
        py,
        Math.max(1, Math.round(pass.size / 3)),
      );

      const error = colorError(painted, rgb, index);

      // La pasada fina se concentra en detalles
      // estructurales y diferencias de color.
      if (
        pass.detail &&
        error < pass.errorThreshold &&
        edge < settings.threshold
      ) {
        continue;
      }

      // Evitar exceso de detalle en el cielo.
      if (region === "sky" && pass.detail) {
        continue;
      }

      const instruction = createBrushInstruction(
        p,
        {
          region,
          proximity,
          edge,
          angle,
          x: px,
          y: py,
          rgb,
        },
        {
          ...settings,
          brushSize: pass.size,
        },
      );

      const probability = clamp(
        pass.coverage * (0.35 + error / 60) * (0.5 + proximity * 0.5),
        0,
        1,
      );

      if (p.random() > probability) continue;

      if (!instructionsByRegion.has(region)) {
        instructionsByRegion.set(region, []);
      }

      instructionsByRegion.get(region).push(instruction);
    }
  }

  // Pintar sin invadir otras regiones.
  for (const [region, instructions] of instructionsByRegion) {
    const mask = masks.get(region);

    if (!mask) continue;

    ctx.save();

    try {
      ctx.clip(mask);

      for (const instruction of instructions) {
        paintBrush(p, instruction, pass.size);
      }
    } finally {
      ctx.restore();
    }
  }
}

// ========================================
// 07 — MAIN PAINTERLY ENGINE
// ========================================

export function renderPainterlyTerrismo(
  p,
  source,
  edges,
  segmentation,
  depthMap,
  options = {},
) {
  if (!source || !edges || !segmentation) return;

  if (
    source.width !== p.width ||
    source.height !== p.height ||
    segmentation.width !== p.width ||
    segmentation.height !== p.height ||
    p.pixelDensity() !== 1
  ) {
    throw new Error("Dimensiones incompatibles en Painterly Engine");
  }

  const settings = {
    seed: 42,
    brushSize: 14,
    threshold: 90,
    paletteStrength: 0.85,
    pressure: 0.65,
    erosion: 0.25,
    emotion: "neutral",
    ...options,
  };

  p.randomSeed(settings.seed);
  p.noiseSeed(settings.seed);

  const reference = createPigmentReference(source, settings);

  const masks = createMasks(segmentation);

  // Capa 1 — grandes valores tonales.
  renderUnderpainting(
    p,
    reference,
    segmentation,
    masks,
    Math.max(8, Math.round(settings.brushSize * 2.5)),
  );

  // Capa 2 — pinceladas amplias.
  renderPass(p, reference, edges, segmentation, depthMap, masks, settings, {
    size: settings.brushSize * 2.5,
    coverage: 1,
    detail: false,
    errorThreshold: 0,
  });

  // Capa 3 — estructura intermedia.
  renderPass(p, reference, edges, segmentation, depthMap, masks, settings, {
    size: settings.brushSize,
    coverage: 0.95,
    detail: false,
    errorThreshold: 0,
  });

  // Capa 4 — detalles seleccionados.
  renderPass(p, reference, edges, segmentation, depthMap, masks, settings, {
    size: Math.max(2, settings.brushSize * 0.35),
    coverage: 0.75,
    detail: true,
    errorThreshold: 18,
  });
}
