import { angularMass } from "./masses.js";
import { PALETTE as C } from "./palette.js";

function polygonArea(points) {
  let area = 0;

  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];

    area += a[0] * b[1] - b[0] * a[1];
  }

  return Math.abs(area) / 2;
}

function centroid(points) {
  return [
    points.reduce((s, p) => s + p[0], 0) / points.length,
    points.reduce((s, p) => s + p[1], 0) / points.length,
  ];
}

// Recorta un polígono contra un semiplano.
function clipPolygon(points, origin, normal, side) {
  const result = [];

  const distance = ([x, y]) =>
    ((x - origin[0]) * normal[0] + (y - origin[1]) * normal[1]) * side;

  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];

    const da = distance(a);
    const db = distance(b);

    if (da >= 0) result.push(a);

    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);

      result.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }

  return result;
}

export function fracture(p, polygon, options = {}) {
  const {
    depth = 4,
    minArea = 1800,
    direction = -0.5,
    tension = 0.7,
  } = options;

  const fragments = [];

  function subdivide(points, level) {
    if (level <= 0 || polygonArea(points) < minArea * 2) {
      fragments.push(points);
      return;
    }

    const center = centroid(points);

    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = direction + p.random(-1, 1) * tension * Math.PI;

      const normal = [Math.cos(angle), Math.sin(angle)];

      const origin = [
        center[0] + p.random(-20, 20),
        center[1] + p.random(-20, 20),
      ];

      const a = clipPolygon(points, origin, normal, 1);

      const b = clipPolygon(points, origin, normal, -1);

      if (
        a.length >= 3 &&
        b.length >= 3 &&
        polygonArea(a) >= minArea &&
        polygonArea(b) >= minArea
      ) {
        subdivide(a, level - 1);
        subdivide(b, level - 1);
        return;
      }
    }

    fragments.push(points);
  }

  subdivide(polygon, depth);

  return fragments;
}

export function paintFractures(p, polygon, options = {}) {
  const {
    palette = [C.charcoal, C.steel, C.redEarth, C.solarOchre, C.mesquite],
    contrast = 0.8,
    erosion = 0.35,
    density = 0.7,
    baseColor = C.steel,
  } = options;

  const fragments = fracture(p, polygon, options);

  // Base pictórica continua.
  angularMass(p, polygon, {
    color: baseColor,
    density: 0.4,
    erosion: 0.2,
  });

  // Evitar que los fragmentos salgan de la silueta.
  p.push();

  const ctx = p.drawingContext;

  ctx.save();
  ctx.beginPath();

  polygon.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.closePath();
  ctx.clip();

  fragments.forEach((points) => {
    const selected = p.random(palette);

    const pigment = p.lerpColor(
      p.color(baseColor),
      p.color(selected),
      contrast,
    );

    angularMass(p, points, {
      color: pigment,
      opacity: p.random(0.85, 1),
      erosion: erosion * p.random(0.5, 1.4),
      density,
      variation: p.random(0.15, 0.5),
      direction: p.random(-1.5, 1.5),
    });
  });

  ctx.restore();
  p.pop();

  return fragments;
}
