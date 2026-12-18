import { PALETTE as C } from "../core/palette.js";

import { paintFractures } from "../core/fractures.js";

import { sierra, sedimentario, erosionado, viento } from "../core/strokes.js";

export function renderGeological(p, seed = 42) {
  p.randomSeed(seed);
  p.noiseSeed(seed);

  p.background(C.limestone);

  // Soporte pictórico.
  p.noStroke();

  for (let i = 0; i < 25000; i++) {
    p.fill(80, 65, 45, p.random(2, 15));

    p.circle(p.random(p.width), p.random(p.height), p.random(0.5, 2));
  }

  // La silueta permanece bajo nuestro control.
  const silhouette = [
    [80, 555],
    [170, 420],
    [240, 460],
    [320, 290],
    [375, 330],
    [455, 125],
    [530, 280],
    [595, 210],
    [670, 380],
    [820, 555],
    [700, 580],
    [530, 565],
    [370, 590],
    [200, 570],
  ];

  // Generación automática de planos.
  paintFractures(p, silhouette, {
    depth: 4,
    minArea: 2400,
    direction: p.radians(-35),
    tension: 0.65,
    contrast: 0.8,
    erosion: 0.35,
    density: 0.7,
    baseColor: C.steel,

    palette: [
      C.charcoal,
      C.charcoal,
      C.steel,
      C.limestone,
      C.redEarth,
      C.solarOchre,
      C.mesquite,
    ],
  });

  // T01 — Gesto estructural seleccionado.
  sierra(p, {
    points: [
      [375, 330],
      [455, 125],
      [530, 280],
    ],
    color: C.charcoal,
    pressure: 0.3,
    density: 0.5,
  });

  // T02 — Memoria geológica.
  sedimentario(p, {
    x: 180,
    y: 465,
    length: 270,
    pressure: 0.15,
    tension: 0.2,
    density: 0.4,
    rotation: p.radians(-12),
    color: C.limestone,
  });

  // T04 — Disolución inferior.
  erosionado(p, {
    x: 110,
    y: 565,
    length: 680,
    pressure: 0.3,
    tension: 0.8,
    density: 0.9,
    color: C.charcoal,
  });

  // T05 — Movimiento y respiración.
  viento(p, {
    x: 60,
    y: 230,
    length: 780,
    pressure: 0.08,
    tension: 0.45,
    density: 0.2,
    color: C.steel,
  });
}
