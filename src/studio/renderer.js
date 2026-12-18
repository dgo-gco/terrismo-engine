import {
  sierra,
  sedimentario,
  espinoso,
  erosionado,
  viento,
  acero,
} from "../core/strokes.js";

import { angularMass } from "../core/masses.js";
import { paintFractures } from "../core/fractures.js";

const strokes = {
  sierra,
  sedimentario,
  espinoso,
  erosionado,
  viento,
  acero,
};

export function renderElement(p, element) {
  const { tool, points, options, seed } = element;

  p.randomSeed(seed);
  p.noiseSeed(seed);

  // Superficie pictórica.
  if (tool === "mass") {
    angularMass(p, points, options);
    return;
  }

  // Superficie subdividida automáticamente.
  if (tool === "fracture") {
    paintFractures(p, points, {
      ...options,
      baseColor: options.color,
    });
    return;
  }

  // Sierra admite trayectorias dirigidas.
  if (tool === "sierra") {
    sierra(p, {
      ...options,
      points,
    });
    return;
  }

  // Los otros trazos conservan su modo
  // procedural orientado por dos puntos.
  const start = points[0];
  const end = points[points.length - 1];

  const dx = end[0] - start[0];
  const dy = end[1] - start[1];

  const length = Math.hypot(dx, dy);

  if (length < 1) return;

  const fn = strokes[tool];

  if (!fn) return;

  fn(p, {
    ...options,
    x: start[0],
    y: start[1],
    length,
    rotation: Math.atan2(dy, dx),
  });
}
