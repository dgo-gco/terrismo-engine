import { luminance } from "./color-quantization.js";

//En lugar de distribuir trazos aleatorios, empezaremos a alinearlos con los contornos presentes en la fotografía.

export function detectEdges(source) {
  source.loadPixels();

  const { width, height, pixels } = source;
  const size = width * height;

  const gray = new Float32Array(size);
  const magnitude = new Float32Array(size);
  const direction = new Float32Array(size);

  // Conversión a escala de grises.
  for (let i = 0; i < size; i++) {
    gray[i] = luminance(pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]);
  }

  // Operador Sobel.
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;

      const a = gray[i - width - 1];
      const b = gray[i - width];
      const c = gray[i - width + 1];

      const d = gray[i - 1];
      const f = gray[i + 1];

      const g = gray[i + width - 1];
      const h = gray[i + width];
      const j = gray[i + width + 1];

      const gx = -a + c - 2 * d + 2 * f - g + j;

      const gy = -a - 2 * b - c + g + 2 * h + j;

      magnitude[i] = Math.hypot(gx, gy);

      // Dirección tangente al contorno.
      direction[i] = Math.atan2(gy, gx) + Math.PI / 2;
    }
  }

  return {
    width,
    height,
    gray,
    magnitude,
    direction,
  };
}

export function renderEdgeMap(p, edges, threshold = 90) {
  p.background(255);
  p.loadPixels();

  for (let i = 0; i < edges.magnitude.length; i++) {
    const strength = edges.magnitude[i];

    const value =
      strength > threshold ? 255 - Math.min(255, strength * 0.65) : 255;

    p.pixels[i * 4] = value;
    p.pixels[i * 4 + 1] = value;
    p.pixels[i * 4 + 2] = value;
    p.pixels[i * 4 + 3] = 255;
  }

  p.updatePixels();
}
