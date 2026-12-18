import { PALETTE } from "./palette.js";
import { drawAngularPath } from "./geometry.js";

const DEFAULTS = {
  x: 0,
  y: 0,
  length: 250,
  pressure: 0.6,
  tension: 0.6,
  density: 0.5,
  rotation: 0,
  color: PALETTE.charcoal,
};

// Motor común para todos los trazos
function withStroke(p, options, render) {
  const o = { ...DEFAULTS, ...options };

  for (const key of ["pressure", "tension", "density"]) {
    o[key] = p.constrain(o[key], 0, 1);
  }

  p.push();
  p.translate(o.x, o.y);
  p.rotate(o.rotation);
  p.strokeCap(p.SQUARE);
  p.strokeJoin(p.MITER);
  p.noFill();

  render(o);
  p.pop();
}

// Pincelada con presión variable e irregularidad.
function brushSegment(p, x1, y1, x2, y2, width, color) {
  p.stroke(color);
  p.strokeWeight(width * p.random(0.65, 1.35));
  p.line(x1, y1, x2, y2);

  // Marcas finas alrededor del pigmento principal.
  for (let i = 0; i < 5; i++) {
    const offset = p.random(-width, width);
    const pigment = p.color(color);
    pigment.setAlpha(p.random(35, 120));

    p.stroke(pigment);
    p.strokeWeight(p.random(0.3, 1.3));
    p.line(x1, y1 + offset, x2, y2 + offset + p.random(-2, 2));
  }
}

// =========================================
// T01 — SIERRA
// Angular, quebrado, abrupto y asimétrico.
// =========================================

export function sierra(p, options = {}) {
  // Modo dirigido: trayectoria explícita.
  if (Array.isArray(options.points)) {
    drawAngularPath(p, options.points, options);
    return;
  }

  // Modo procedural: trayectoria generada.
  withStroke(p, options, (o) => {
    const segments = 4 + Math.floor(o.density * 6);

    const amplitude = o.length * (0.05 + o.tension * 0.25);

    const points = [[0, 0]];

    for (let i = 1; i <= segments; i++) {
      const x = (o.length * i) / segments;

      const y = p.random(-amplitude, amplitude * 0.65);

      points.push([x, y]);
    }

    drawAngularPath(p, points, {
      color: o.color,
      pressure: o.pressure,
      density: o.density,
      fragmentation: options.fragmentation ?? 0.2,
    });
  });
}

// =========================================
// T02 — SEDIMENTARIO
// Capas, acumulación, tiempo y memoria.
// =========================================

export function sedimentario(p, options = {}) {
  withStroke(p, options, (o) => {
    const layers = 3 + Math.floor(o.density * 9);
    const spacing = 5 + o.pressure * 10;

    for (let j = 0; j < layers; j++) {
      const offset = (j - (layers - 1) / 2) * spacing;
      const start = p.random(0, o.length * 0.08);
      const end = o.length * p.random(0.75, 1);
      const segments = 8;

      let x = start;
      let y = offset;

      for (let i = 1; i <= segments; i++) {
        const nx = start + ((end - start) * i) / segments;
        const ny = offset + p.random(-o.tension * 9, o.tension * 9);

        brushSegment(p, x, y, nx, ny, 1 + o.pressure * p.random(3, 8), o.color);

        x = nx;
        y = ny;
      }
    }
  });
}

// =========================================
// T03 — ESPINOSO
// Ramificaciones finas, agudas y asimétricas.
// =========================================

export function espinoso(p, options = {}) {
  withStroke(p, options, (o) => {
    const branches = 4 + Math.floor(o.density * 12);
    const rise = o.length * (0.12 + o.tension * 0.18);

    brushSegment(
      p,
      0,
      rise / 2,
      o.length,
      -rise / 2,
      1 + o.pressure * 3,
      o.color,
    );

    for (let i = 0; i < branches; i++) {
      const t = p.random(0.08, 0.94);
      const x = t * o.length;
      const y = rise / 2 - t * rise;

      const side = p.random() > 0.5 ? 1 : -1;
      const reach = o.length * p.random(0.06, 0.25);

      const nx = x + reach * p.random(0.3, 0.8);
      const ny = y + side * reach;

      p.stroke(o.color);
      p.strokeWeight(p.random(0.5, 1.5 + o.pressure));
      p.line(x, y, nx, ny);

      // Ramificación secundaria.
      if (p.random() < o.density) {
        const bx = (x + nx) / 2;
        const by = (y + ny) / 2;

        p.strokeWeight(0.6);
        p.line(bx, by, bx + reach * 0.4, by - side * reach * 0.35);
      }
    }
  });
}

// =========================================
// T04 — EROSIONADO
// Pincel seco, pérdida de materia y desgaste.
// =========================================

export function erosionado(p, options = {}) {
  withStroke(p, options, (o) => {
    const particles = 40 + Math.floor(o.density * 500);
    const spread = 8 + o.tension * 50;

    for (let i = 0; i < particles; i++) {
      const x = p.random(0, o.length);

      // Zonas donde desaparece el pigmento.
      if (p.noise(x * 0.035) < 0.4) continue;

      const y = p.randomGaussian(0, spread * 0.25);
      const size = p.random(1, 8 + o.pressure * 18);
      const pigment = p.color(o.color);

      pigment.setAlpha(p.random(20, 190));

      p.stroke(pigment);
      p.strokeWeight(p.random(0.3, 1 + o.pressure * 3));

      p.line(x, y, Math.min(x + size, o.length), y + p.random(-3, 3));
    }
  });
}

// =========================================
// T05 — VIENTO
// Curvas largas, abiertas y fluidas.
// =========================================

export function viento(p, options = {}) {
  withStroke(p, options, (o) => {
    const ribbons = 1 + Math.floor(o.density * 5);
    const amplitude = o.length * (0.06 + o.tension * 0.22);

    for (let i = 0; i < ribbons; i++) {
      const offset = (i - (ribbons - 1) / 2) * 7;
      const pigment = p.color(o.color);

      pigment.setAlpha(p.random(120, 255));

      p.stroke(pigment);
      p.strokeWeight((0.7 + o.pressure * 5) * p.random(0.4, 1));

      p.bezier(
        0,
        offset,
        o.length * 0.35,
        amplitude + offset,
        o.length * 0.55,
        -amplitude + offset,
        o.length,
        -amplitude * 0.3 + offset,
      );
    }
  });
}

// =========================================
// T06 — ACERO
// Rectitud, peso, estructura y compactación.
// =========================================

export function acero(p, options = {}) {
  withStroke(p, options, (o) => {
    const thickness = 6 + o.pressure * 32;
    const rise = o.length * o.tension * 0.18;

    p.noStroke();
    p.fill(o.color);

    // Cuerpo central compacto.
    p.quad(
      0,
      -thickness / 2,
      o.length,
      -rise - thickness / 2,
      o.length,
      -rise + thickness / 2,
      0,
      thickness / 2,
    );

    // Marcas estructurales paralelas.
    const marks = Math.floor(o.density * 5);

    for (let i = 0; i < marks; i++) {
      const offset = p.random(thickness * 0.7, thickness * 1.7);

      const start = p.random(0, o.length * 0.2);
      const end = o.length * p.random(0.65, 1);

      p.stroke(o.color);
      p.strokeWeight(p.random(1, 3 + o.pressure * 5));

      p.line(
        start,
        offset - (rise * start) / o.length,
        end,
        offset - (rise * end) / o.length,
      );
    }
  });
}
