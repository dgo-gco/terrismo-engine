import { luminance } from "./color-quantization.js";

export const REGIONS = {
  SKY: "sky",
  MOUNTAIN: "mountain",
  VEGETATION: "vegetation",
  ARCHITECTURE: "architecture",
  GROUND: "ground",
  OTHER: "other",
};

function rgbAt(source, x, y) {
  const i = (y * source.width + x) * 4;
  return [source.pixels[i], source.pixels[i + 1], source.pixels[i + 2]];
}

function colorFeatures(r, g, b) {
  const light = luminance(r, g, b);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const saturation = max === 0 ? 0 : (max - min) / max;

  return { light, saturation };
}

export function classifyPixel(r, g, b, x, y, width, height, edge = 0) {
  const { light, saturation } = colorFeatures(r, g, b);
  const topBias = y / height;
  const blueDominant = b > r && b > g;
  const greenDominant = g > r && g > b;
  const dark = light < 95;

  // cielo: claro, arriba, poco borde estructural, ligeramente azulado
  if (
    topBias < 0.45 &&
    light > 120 &&
    saturation < 0.45 &&
    (blueDominant || (b >= r && b >= g))
  ) {
    return REGIONS.SKY;
  }

  // vegetación: verde dominante
  if (greenDominant && g > 70) {
    return REGIONS.VEGETATION;
  }

  // arquitectura: alto contraste + tonos neutros/rectos
  if (edge > 110 && saturation < 0.35 && light > 60 && light < 210) {
    return REGIONS.ARCHITECTURE;
  }

  // montaña / relieve: zona media-superior, neutra o terrosa
  if (topBias < 0.75 && light > 55 && light < 180 && saturation < 0.5) {
    return REGIONS.MOUNTAIN;
  }

  // suelo / vegetación baja / resto inferior
  if (topBias >= 0.55) {
    return REGIONS.GROUND;
  }

  if (dark) {
    return REGIONS.MOUNTAIN;
  }

  return REGIONS.OTHER;
}

export function segmentImage(source, edges) {
  source.loadPixels();

  const { width, height } = source;
  const labels = new Array(width * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const [r, g, b] = rgbAt(source, x, y);
      const edge = edges ? edges.magnitude[i] : 0;

      labels[i] = classifyPixel(r, g, b, x, y, width, height, edge);
    }
  }

  return { width, height, labels };
}

export function regionColor(label) {
  switch (label) {
    case REGIONS.SKY:
      return [180, 205, 225];
    case REGIONS.MOUNTAIN:
      return [120, 130, 140];
    case REGIONS.VEGETATION:
      return [110, 135, 95];
    case REGIONS.ARCHITECTURE:
      return [170, 165, 150];
    case REGIONS.GROUND:
      return [145, 125, 95];
    default:
      return [200, 190, 170];
  }
}

export function renderSegmentationMap(p, segmentation) {
  p.loadPixels();

  for (let i = 0; i < segmentation.labels.length; i++) {
    const [r, g, b] = regionColor(segmentation.labels[i]);

    p.pixels[i * 4] = r;
    p.pixels[i * 4 + 1] = g;
    p.pixels[i * 4 + 2] = b;
    p.pixels[i * 4 + 3] = 255;
  }

  p.updatePixels();
}

export function smoothSegmentation(segmentation, radius = 3, iterations = 2) {
  const { width, height } = segmentation;

  let current = [...segmentation.labels];

  for (let iteration = 0; iteration < iterations; iteration++) {
    const next = [...current];

    for (let y = radius; y < height - radius; y++) {
      for (let x = radius; x < width - radius; x++) {
        const counts = new Map();

        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const index = (y + dy) * width + (x + dx);

            const label = current[index];

            counts.set(label, (counts.get(label) || 0) + 1);
          }
        }

        let bestLabel = current[y * width + x];
        let bestCount = 0;

        for (const [label, count] of counts) {
          if (count > bestCount) {
            bestLabel = label;
            bestCount = count;
          }
        }

        next[y * width + x] = bestLabel;
      }
    }

    current = next;
  }

  return {
    width,
    height,
    labels: current,
  };
}
