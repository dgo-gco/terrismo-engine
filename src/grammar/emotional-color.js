const PROFILES = {
  neutral: {
    contrast: 1,
    saturation: 1,
    warmth: 0,
    fade: 0,
    brightness: 0,
  },

  nostalgia: {
    contrast: 0.78,
    saturation: 0.65,
    warmth: 0.35,
    fade: 0.12,
    brightness: 5,
  },

  fortaleza: {
    contrast: 1.45,
    saturation: 0.9,
    warmth: 0.05,
    fade: 0,
    brightness: -8,
  },

  serenidad: {
    contrast: 0.65,
    saturation: 0.55,
    warmth: -0.08,
    fade: 0.18,
    brightness: 12,
  },

  esperanza: {
    contrast: 1.05,
    saturation: 1.15,
    warmth: 0.4,
    fade: 0.03,
    brightness: 15,
  },

  melancolia: {
    contrast: 0.85,
    saturation: 0.4,
    warmth: -0.35,
    fade: 0.08,
    brightness: -12,
  },
};

function clamp(value) {
  return Math.max(0, Math.min(255, value));
}

export function emotionalColor(rgb, emotion = "neutral") {
  const profile = PROFILES[emotion] ?? PROFILES.neutral;

  let [r, g, b] = rgb;

  const gray = r * 0.2126 + g * 0.7152 + b * 0.0722;

  // Saturación.
  r = gray + (r - gray) * profile.saturation;
  g = gray + (g - gray) * profile.saturation;
  b = gray + (b - gray) * profile.saturation;

  // Contraste.
  r = 128 + (r - 128) * profile.contrast;
  g = 128 + (g - 128) * profile.contrast;
  b = 128 + (b - 128) * profile.contrast;

  // Temperatura.
  r += profile.warmth * 45;
  g += profile.warmth * 12;
  b -= profile.warmth * 40;

  // Luminosidad.
  r += profile.brightness;
  g += profile.brightness;
  b += profile.brightness;

  // Desgaste hacia nuestro soporte de caliza.
  const limestone = [222, 212, 188];

  return [r, g, b].map((value, i) =>
    Math.round(clamp(value + (limestone[i] - value) * profile.fade)),
  );
}
