import { getEmotion } from "./emotions.js";
import { getRegionRule } from "./region-rules.js";

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function chooseStroke(p, strokes, angularity, edgeStrength) {
  const angular = ["sierra", "acero", "espinoso"];

  const weighted = strokes.map((stroke) => {
    const isAngular = angular.includes(stroke.type);

    const multiplier = isAngular
      ? 0.4 + angularity * 1.6 + edgeStrength
      : 1.4 - angularity * 0.6;

    return {
      ...stroke,
      weight: stroke.weight * multiplier,
    };
  });

  const total = weighted.reduce((sum, stroke) => sum + stroke.weight, 0);

  let random = p.random(total);

  for (const stroke of weighted) {
    random -= stroke.weight;

    if (random <= 0) {
      return stroke.type;
    }
  }

  return weighted[0].type;
}

function resolveOrientation(p, orientation, angle, edgeStrength, x, y) {
  switch (orientation) {
    case "horizontal":
      return p.random(-0.15, 0.15);

    case "orthogonal":
      return Math.round(angle / (Math.PI / 2)) * (Math.PI / 2);

    case "organic":
      return edgeStrength > 0.2
        ? angle + p.random(-0.3, 0.3)
        : p.noise(x * 0.015, y * 0.015) * Math.PI;

    case "contour":
    default:
      return edgeStrength > 0.15 ? angle : -0.6 + p.noise(x * 0.01, y * 0.01);
  }
}

export function createBrushInstruction(p, context, settings = {}) {
  const { region, proximity = 0.5, edge = 0, angle = 0, x, y, rgb } = context;

  const {
    emotion = "neutral",
    brushSize = 14,
    pressure = 0.65,
    erosion = 0.25,
  } = settings;

  const rule = getRegionRule(region);
  const mood = getEmotion(emotion);

  const near = clamp(proximity);
  const edgeStrength = clamp(edge / 400);

  // Perspectiva pictórica.
  const depthPressure = 0.2 + near * 0.8;
  const depthDetail = 0.3 + near * 0.7;
  const depthContrast = 0.4 + near * 0.6;

  // Los bordes importantes requieren mayor precisión.
  const detailScale = 1.6 - edgeStrength * 1.1;

  const type = chooseStroke(p, rule.strokes, mood.angularity, edgeStrength);

  const finalPressure = clamp(
    pressure * rule.pressure * mood.pressure * depthPressure,
  );

  const finalDensity = clamp(rule.density * mood.density * depthDetail);

  const finalTension = clamp(rule.tension * mood.tension);

  const finalErosion = clamp(erosion * rule.erosion * mood.erosion);

  const finalContrast = rule.contrast * mood.contrast * depthContrast;

  const finalScale = brushSize * rule.scale * mood.scale * detailScale;

  const rotation = resolveOrientation(
    p,
    rule.orientation,
    angle,
    edgeStrength,
    x,
    y,
  );

  return {
    type,
    x,
    y,
    length: Math.max(2, finalScale),
    pressure: finalPressure,
    tension: finalTension,
    density: finalDensity,
    erosion: finalErosion,
    contrast: finalContrast,
    rotation,
    rgb,
    warmth: mood.warmth,
    opacity: rule.opacity,
    probability: clamp(finalDensity * 1.5 + edgeStrength * 0.25),
  };
}
