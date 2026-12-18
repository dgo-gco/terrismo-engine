export function drawAngularPath(p, points, options = {}) {
  const {
    color = "#292B2B",
    pressure = 0.6,
    fragmentation = 0.15,
    density = 0.5,
  } = options;

  if (!Array.isArray(points) || points.length < 2) return;

  const baseWidth = 1 + pressure * 18;

  p.push();
  p.noStroke();

  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];

    const dx = x2 - x1;
    const dy = y2 - y1;
    const distance = Math.hypot(dx, dy);

    if (distance === 0) continue;

    // Vector perpendicular al segmento.
    const nx = -dy / distance;
    const ny = dx / distance;

    // Presión variable en ambos extremos.
    const w1 = baseWidth * p.random(0.3, 1.1);
    const w2 = baseWidth * p.random(0.15, 0.9);

    p.fill(color);

    // Cuerpo angular de la pincelada.
    p.quad(
      x1 + (nx * w1) / 2,
      y1 + (ny * w1) / 2,

      x2 + (nx * w2) / 2,
      y2 + (ny * w2) / 2,

      x2 - (nx * w2) / 2,
      y2 - (ny * w2) / 2,

      x1 - (nx * w1) / 2,
      y1 - (ny * w1) / 2,
    );

    // Marcas secundarias de pigmento.
    const marks = Math.floor(distance * density);

    for (let j = 0; j < marks; j++) {
      if (p.random() < fragmentation) continue;

      const t = p.random();
      const offset = p.random(-baseWidth, baseWidth);

      const x = p.lerp(x1, x2, t) + nx * offset;
      const y = p.lerp(y1, y2, t) + ny * offset;

      const pigment = p.color(color);
      pigment.setAlpha(p.random(20, 100));

      p.stroke(pigment);
      p.strokeWeight(p.random(0.3, 1.5));

      p.line(
        x,
        y,
        x + (dx / distance) * p.random(2, 8),
        y + (dy / distance) * p.random(2, 8),
      );

      p.noStroke();
    }
  }

  p.pop();
}
