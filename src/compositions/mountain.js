import { PALETTE as C } from "../core/palette.js";
import { angularMass } from "../core/masses.js";

import {
  sierra,
  sedimentario,
  erosionado,
  espinoso,
  viento,
} from "../core/strokes.js";

export function renderMountain(p, seed = 42) {
  p.randomSeed(seed);
  p.noiseSeed(seed);

  p.background(C.limestone);

  // Textura del soporte
  p.noStroke();

  for (let i = 0; i < 25000; i++) {
    p.fill(80, 65, 45, p.random(2, 15));
    p.circle(p.random(p.width), p.random(p.height), p.random(0.5, 2));
  }

  // PLANO 01 — Sombra principal
  angularMass(
    p,
    [
      [110, 560],
      [240, 380],
      [310, 420],
      [460, 110],
      [410, 340],
      [500, 550],
    ],
    {
      color: C.charcoal,
      erosion: 0.35,
      density: 0.7,
      variation: 0.35,
    },
  );

  // PLANO 02 — Caliza y acero
  angularMass(
    p,
    [
      [460, 110],
      [540, 300],
      [620, 220],
      [590, 450],
      [500, 550],
      [410, 340],
    ],
    {
      color: C.steel,
      erosion: 0.3,
      density: 0.65,
      variation: 0.5,
      direction: 1.1,
    },
  );

  // PLANO 03 — Tierra
  angularMass(
    p,
    [
      [620, 220],
      [770, 560],
      [590, 450],
    ],
    {
      color: C.redEarth,
      erosion: 0.4,
      density: 0.7,
      variation: 0.35,
    },
  );

  // PLANO 04 — Luz
  angularMass(
    p,
    [
      [460, 110],
      [480, 190],
      [448, 265],
      [410, 340],
    ],
    {
      color: C.limestone,
      erosion: 0.15,
      density: 0.4,
      variation: 0.2,
    },
  );

  // PLANO 05 — Sedimento mineral
  angularMass(
    p,
    [
      [175, 470],
      [310, 420],
      [410, 340],
      [380, 455],
      [260, 510],
    ],
    {
      color: C.solarOchre,
      erosion: 0.55,
      density: 0.8,
      variation: 0.4,
    },
  );

  // PLANO 06 — Fragmentación inferior
  angularMass(
    p,
    [
      [380, 455],
      [500, 550],
      [660, 510],
      [560, 590],
      [300, 570],
    ],
    {
      color: C.mesquite,
      opacity: 0.85,
      erosion: 0.65,
      density: 0.7,
      variation: 0.3,
    },
  );

  // T01 — Fracturas estructurales
  sierra(p, {
    points: [
      [460, 110],
      [410, 340],
      [500, 550],
    ],
    color: C.charcoal,
    pressure: 0.25,
    density: 0.8,
    fragmentation: 0.4,
  });

  // T02 — Memoria geológica
  sedimentario(p, {
    x: 200,
    y: 465,
    length: 200,
    pressure: 0.15,
    tension: 0.2,
    density: 0.4,
    rotation: p.radians(-18),
    color: C.limestone,
  });

  // T03 — Tensión
  espinoso(p, {
    x: 510,
    y: 380,
    length: 120,
    pressure: 0.12,
    tension: 0.5,
    density: 0.3,
    rotation: p.radians(65),
    color: C.charcoal,
  });

  // T04 — Erosión
  erosionado(p, {
    x: 130,
    y: 555,
    length: 620,
    pressure: 0.3,
    tension: 0.7,
    density: 0.85,
    color: C.redEarth,
  });

  // T05 — Viento
  viento(p, {
    x: 70,
    y: 280,
    length: 760,
    pressure: 0.07,
    tension: 0.4,
    density: 0.1,
    color: C.steel,
  });
}
