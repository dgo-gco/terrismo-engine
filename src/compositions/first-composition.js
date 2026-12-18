import { PALETTE } from '../core/palette.js';
import {
  sierra,
  sedimentario,
  erosionado,
  viento,
} from '../core/strokes.js';

export function renderFirstComposition(p, seed = 42) {
  p.randomSeed(seed);
  p.noiseSeed(seed);

  p.background(PALETTE.limestone);

  // Textura general del fondo
  p.noStroke();
  for (let i = 0; i < 30000; i++) {
    p.fill(80, 65, 45, p.random(2, 12));
    p.circle(
      p.random(p.width),
      p.random(p.height),
      p.random(0.4, 1.8)
    );
  }

  // Mancha base muy sutil para evitar que todo se vea demasiado "vector"
  for (let i = 0; i < 80; i++) {
    p.fill(163, 79, 50, p.random(8, 20));
    const x = p.random(80, p.width - 80);
    const y = p.random(80, p.height - 80);
    const w = p.random(20, 80);
    const h = p.random(10, 40);
    p.push();
    p.translate(x, y);
    p.rotate(p.random(-0.6, 0.6));
    p.rect(-w / 2, -h / 2, w, h);
    p.pop();
  }

  // 1) Sedimentario — estructura de memoria / base del espacio
  sedimentario(p, {
    x: 130,
    y: 310,
    length: 620,
    pressure: 0.45,
    tension: 0.35,
    density: 0.75,
    rotation: p.radians(-4),
    color: PALETTE.redEarth,
  });

  sedimentario(p, {
    x: 150,
    y: 350,
    length: 560,
    pressure: 0.35,
    tension: 0.30,
    density: 0.60,
    rotation: p.radians(3),
    color: PALETTE.solarOchre,
  });

  // 2) Sierra — gesto central
  sierra(p, {
    x: 180,
    y: 330,
    length: 420,
    pressure: 0.82,
    tension: 0.92,
    density: 0.45,
    rotation: p.radians(-8),
    color: PALETTE.charcoal,
  });

  // Segunda sierra más corta para crear diálogo
  sierra(p, {
    x: 360,
    y: 410,
    length: 220,
    pressure: 0.52,
    tension: 0.80,
    density: 0.28,
    rotation: p.radians(9),
    color: PALETTE.charcoal,
  });

  // 3) Viento — curva que atraviesa y suaviza
  viento(p, {
    x: 120,
    y: 280,
    length: 640,
    pressure: 0.22,
    tension: 0.58,
    density: 0.40,
    rotation: p.radians(2),
    color: PALETTE.steel,
  });

  // Segunda corriente de viento más tenue
  viento(p, {
    x: 170,
    y: 450,
    length: 500,
    pressure: 0.12,
    tension: 0.44,
    density: 0.22,
    rotation: p.radians(-6),
    color: PALETTE.gulfBlue,
  });

  // 4) Erosionado — pérdida de materia / respiración
  erosionado(p, {
    x: 200,
    y: 295,
    length: 420,
    pressure: 0.24,
    tension: 0.65,
    density: 0.55,
    rotation: p.radians(-10),
    color: PALETTE.redEarth,
  });

  erosionado(p, {
    x: 280,
    y: 430,
    length: 260,
    pressure: 0.18,
    tension: 0.45,
    density: 0.50,
    rotation: p.radians(8),
    color: PALETTE.charcoal,
  });

  // Salpicaduras muy leves para quitar limpieza excesiva
  for (let i = 0; i < 140; i++) {
    const palette = [
      PALETTE.charcoal,
      PALETTE.redEarth,
      PALETTE.solarOchre,
    ];
    const c = p.color(p.random(palette));
    c.setAlpha(p.random(15, 55));
    p.fill(c);
    p.noStroke();
    p.circle(
      p.random(110, 760),
      p.random(160, 560),
      p.random(1, 5)
    );
  }
}