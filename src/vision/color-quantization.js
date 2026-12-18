import { PALETTE } from "../core/palette.js";

//Translate images to our pattette of pigments. This is done by calculating the nearest pigment for each pixel and then interpolating between the original color and the pigment color based on a strength parameter. The result is a new image that has been quantized to the palette of pigments, giving it a more cohesive and stylized appearance.

export function hexToRgb(hex) {
  const value = parseInt(hex.replace("#", ""), 16);

  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function luminance(r, g, b) {
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

export const pigments = Object.entries(PALETTE).map(([name, hex]) => {
  const rgb = hexToRgb(hex);

  return {
    name,
    hex,
    rgb,
    light: luminance(...rgb),
  };
});

export function nearestPigment(r, g, b) {
  const light = luminance(r, g, b);

  let selected = pigments[0];
  let minimum = Infinity;

  for (const pigment of pigments) {
    const [pr, pg, pb] = pigment.rgb;

    // Distancia cromática.
    const colorDistance =
      0.3 * (r - pr) ** 2 + 0.59 * (g - pg) ** 2 + 0.11 * (b - pb) ** 2;

    // Priorizar las relaciones de luz y sombra.
    const lightDistance = (light - pigment.light) ** 2;

    const distance = colorDistance * 0.4 + lightDistance * 0.6;

    if (distance < minimum) {
      minimum = distance;
      selected = pigment;
    }
  }

  return selected;
}

export function interpretColor(r, g, b, strength = 1) {
  const pigment = nearestPigment(r, g, b);

  const originalLight = luminance(r, g, b);
  const pigmentLight = pigment.light;

  const difference = originalLight - pigmentLight;

  // Conservar las variaciones de iluminación.
  const tonalPreservation = 0.85;

  const target = pigment.rgb.map((value) =>
    Math.max(0, Math.min(255, value + difference * tonalPreservation)),
  );

  return [r, g, b].map((value, i) =>
    Math.round(value + (target[i] - value) * strength),
  );
}

export function quantizeImage(source, strength = 1) {
  source.loadPixels();

  const result = new Uint8ClampedArray(source.pixels.length);

  for (let i = 0; i < source.pixels.length; i += 4) {
    const rgb = interpretColor(
      source.pixels[i],
      source.pixels[i + 1],
      source.pixels[i + 2],
      strength,
    );

    result[i] = rgb[0];
    result[i + 1] = rgb[1];
    result[i + 2] = rgb[2];
    result[i + 3] = 255;
  }

  return result;
}
