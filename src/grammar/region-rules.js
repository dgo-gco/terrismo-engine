export const REGION_RULES = {
  sky: {
    strokes: [
      { type: "viento", weight: 0.85 },
      { type: "erosionado", weight: 0.15 },
    ],
    pressure: 0.12,
    tension: 0.2,
    density: 0.12,
    scale: 2.2,
    contrast: 0.35,
    erosion: 0.15,
    orientation: "horizontal",
    opacity: 0.35,
  },

  mountain: {
    strokes: [
      { type: "sierra", weight: 0.65 },
      { type: "sedimentario", weight: 0.25 },
      { type: "erosionado", weight: 0.1 },
    ],
    pressure: 0.55,
    tension: 0.8,
    density: 0.3,
    scale: 1.4,
    contrast: 0.85,
    erosion: 0.45,
    orientation: "contour",
    opacity: 0.65,
  },

  vegetation: {
    strokes: [
      { type: "espinoso", weight: 0.55 },
      { type: "erosionado", weight: 0.45 },
    ],
    pressure: 0.25,
    tension: 0.55,
    density: 0.45,
    scale: 0.65,
    contrast: 0.75,
    erosion: 0.6,
    orientation: "organic",
    opacity: 0.55,
  },

  architecture: {
    strokes: [
      { type: "acero", weight: 0.75 },
      { type: "sierra", weight: 0.25 },
    ],
    pressure: 0.65,
    tension: 0.35,
    density: 0.2,
    scale: 0.9,
    contrast: 1,
    erosion: 0.15,
    orientation: "orthogonal",
    opacity: 0.8,
  },

  ground: {
    strokes: [
      { type: "sedimentario", weight: 0.65 },
      { type: "erosionado", weight: 0.35 },
    ],
    pressure: 0.3,
    tension: 0.35,
    density: 0.35,
    scale: 1,
    contrast: 0.6,
    erosion: 0.5,
    orientation: "horizontal",
    opacity: 0.6,
  },

  other: {
    strokes: [
      { type: "sierra", weight: 0.3 },
      { type: "erosionado", weight: 0.5 },
      { type: "viento", weight: 0.2 },
    ],
    pressure: 0.2,
    tension: 0.3,
    density: 0.2,
    scale: 0.8,
    contrast: 0.5,
    erosion: 0.3,
    orientation: "contour",
    opacity: 0.45,
  },
};

export function getRegionRule(region) {
  return REGION_RULES[region] ?? REGION_RULES.other;
}
