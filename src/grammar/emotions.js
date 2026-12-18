export const EMOTIONS = {
  neutral: {
    name: "Neutral",
    pressure: 1,
    tension: 1,
    density: 1,
    erosion: 1,
    contrast: 1,
    scale: 1,
    warmth: 0,
    angularity: 0.6,
  },

  nostalgia: {
    name: "Nostalgia",
    pressure: 0.65,
    tension: 0.7,
    density: 0.85,
    erosion: 1.6,
    contrast: 0.8,
    scale: 1.25,
    warmth: 0.18,
    angularity: 0.65,
  },

  fortaleza: {
    name: "Fortaleza",
    pressure: 1.4,
    tension: 1.3,
    density: 1.1,
    erosion: 0.5,
    contrast: 1.35,
    scale: 1.4,
    warmth: 0.02,
    angularity: 0.95,
  },

  serenidad: {
    name: "Serenidad",
    pressure: 0.45,
    tension: 0.35,
    density: 0.6,
    erosion: 0.35,
    contrast: 0.7,
    scale: 1.6,
    warmth: 0,
    angularity: 0.2,
  },

  esperanza: {
    name: "Esperanza",
    pressure: 0.8,
    tension: 0.85,
    density: 0.9,
    erosion: 0.6,
    contrast: 1.05,
    scale: 1.15,
    warmth: 0.25,
    angularity: 0.5,
  },

  melancolia: {
    name: "Melancolía",
    pressure: 0.55,
    tension: 0.8,
    density: 0.7,
    erosion: 1.3,
    contrast: 0.85,
    scale: 1.2,
    warmth: -0.15,
    angularity: 0.55,
  },
};

export function getEmotion(name) {
  return EMOTIONS[name] ?? EMOTIONS.neutral;
}
