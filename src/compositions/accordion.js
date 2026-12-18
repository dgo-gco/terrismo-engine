import { PALETTE as C } from "../core/palette.js";

import {
  sierra,
  sedimentario,
  espinoso,
  erosionado,
  viento,
  acero,
} from "../core/strokes.js";

export function renderAccordion(p, seed = 42) {
  p.randomSeed(seed);
  p.noiseSeed(seed);

  p.background(C.limestone);

  // T01 — Contorno principal de la montaña.
  sierra(p, {
    points: [
      [280, 440],
      [330, 340],
      [365, 370],
      [450, 130],
      [505, 245],
      [550, 195],
      [590, 405],
    ],
    pressure: 0.85,
    density: 0.65,
    color: C.charcoal,
  });

  // T01 — Fracturas interiores.
  const fractures = [
    [
      [330, 340],
      [355, 410],
      [365, 428],
    ],
    [
      [450, 130],
      [428, 285],
      [490, 420],
    ],
    [
      [550, 195],
      [530, 325],
      [555, 410],
    ],
  ];

  fractures.forEach((points) => {
    sierra(p, {
      points,
      pressure: 0.35,
      density: 0.7,
      color: C.redEarth,
    });
  });

  // T02 — Estratos de la montaña.
  sedimentario(p, {
    x: 375,
    y: 310,
    length: 155,
    pressure: 0.25,
    tension: 0.3,
    density: 0.4,
    color: C.solarOchre,
  });

  sedimentario(p, {
    x: 350,
    y: 390,
    length: 210,
    pressure: 0.3,
    tension: 0.4,
    density: 0.5,
    color: C.redEarth,
  });

  // T01 — Pliegues del fuelle.
  const folds = 11;

  for (let i = 0; i < folds; i++) {
    const t = i / (folds - 1);
    const x = p.lerp(280, 590, t);
    const y = p.lerp(440, 405, t);

    sierra(p, {
      points: [
        [x, y],
        [x + 12, y + 65],
        [x, y + 125],
      ],
      pressure: i % 2 ? 0.35 : 0.65,
      density: 0.35,
      color: i % 2 ? C.redEarth : C.charcoal,
    });
  }

  // T06 — Cuerpo izquierdo del acordeón.
  acero(p, {
    x: 155,
    y: 420,
    length: 125,
    pressure: 0.8,
    tension: 0.1,
    density: 0.15,
    rotation: p.HALF_PI,
    color: C.charcoal,
  });

  acero(p, {
    x: 175,
    y: 430,
    length: 135,
    pressure: 0.9,
    tension: 0,
    density: 0,
    color: C.charcoal,
  });

  acero(p, {
    x: 175,
    y: 560,
    length: 115,
    pressure: 0.8,
    tension: 0,
    density: 0,
    color: C.charcoal,
  });

  // T06 — Cuerpo derecho del acordeón.
  acero(p, {
    x: 620,
    y: 405,
    length: 145,
    pressure: 1,
    tension: 0,
    density: 0,
    rotation: p.HALF_PI,
    color: C.redEarth,
  });

  acero(p, {
    x: 680,
    y: 400,
    length: 155,
    pressure: 1,
    tension: 0,
    density: 0,
    rotation: p.HALF_PI,
    color: C.redEarth,
  });

  acero(p, {
    x: 640,
    y: 400,
    length: 155,
    pressure: 0.9,
    tension: 0,
    density: 0,
    rotation: p.HALF_PI,
    color: C.redEarth,
  });

  // T06 — Teclas.
  for (let i = 0; i < 10; i++) {
    acero(p, {
      x: 180,
      y: 450 + i * 10,
      length: i % 3 === 0 ? 45 : 70,
      pressure: 0.02,
      tension: 0,
      density: 0,
      color: C.limestone,
    });
  }

  // Botones: marcas puntuales auxiliares.
  p.noStroke();
  p.fill(C.limestone);

  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 3; col++) {
      p.circle(620 + col * 18, 430 + row * 19, 4);
    }
  }

  // T03 — Tensión en el punto de transformación.
  espinoso(p, {
    x: 375,
    y: 420,
    length: 90,
    pressure: 0.2,
    tension: 0.5,
    density: 0.3,
    rotation: -p.PI / 3,
    color: C.charcoal,
  });

  // T05 — Movimiento del aire.
  viento(p, {
    x: 170,
    y: 290,
    length: 530,
    pressure: 0.15,
    tension: 0.65,
    density: 0.2,
    color: C.steel,
  });

  // T04 — Desgaste en la transición.
  erosionado(p, {
    x: 285,
    y: 420,
    length: 300,
    pressure: 0.3,
    tension: 0.5,
    density: 0.7,
    color: C.redEarth,
  });
}
