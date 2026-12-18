export function angularMass(p, points, options = {}) {
  const {
    color = "#292B2B",
    opacity = 1,
    erosion = 0.3,
    density = 0.5,
    variation = 0.2,
    direction = -0.5,
  } = options;

  if (points.length < 3) return;

  p.push();

  const pigment = p.color(color);
  pigment.setAlpha(opacity * 255);

  // Masa principal
  p.noStroke();
  p.fill(pigment);

  p.beginShape();

  points.forEach(([x, y]) => {
    p.vertex(x, y);
  });

  p.endShape(p.CLOSE);

  // Limitar la textura al interior del polígono
  const ctx = p.drawingContext;

  ctx.save();
  ctx.beginPath();

  points.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.closePath();
  ctx.clip();

  const xs = points.map((pt) => pt[0]);
  const ys = points.map((pt) => pt[1]);

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const area = (maxX - minX) * (maxY - minY);

  // Variaciones internas del pigmento
  const marks = Math.floor(area * density * 0.015);

  for (let i = 0; i < marks; i++) {
    const x = p.random(minX, maxX);
    const y = p.random(minY, maxY);

    const tone = p.lerpColor(
      p.color(color),
      p.color(p.random() > 0.5 ? "#DED4BC" : "#292B2B"),
      p.random(0, variation),
    );

    tone.setAlpha(p.random(20, 100));

    p.stroke(tone);
    p.strokeWeight(p.random(0.5, 4));

    const length = p.random(2, 35);

    p.line(
      x,
      y,
      x + Math.cos(direction) * length,
      y + Math.sin(direction) * length,
    );
  }

  // Desgaste de la materia
  for (let i = 0; i < area * erosion * 0.008; i++) {
    const x = p.random(minX, maxX);
    const y = p.random(minY, maxY);

    if (p.noise(x * 0.025, y * 0.025) < 0.45) {
      continue;
    }

    p.noStroke();
    p.fill(222, 212, 188, p.random(15, 100));

    p.ellipse(x, y, p.random(1, 7), p.random(0.5, 3));
  }

  ctx.restore();
  p.pop();
}
