export function renderDepthMap(p, depthMap, invert = false) {
  p.loadPixels();

  for (let y = 0; y < p.height; y++) {
    for (let x = 0; x < p.width; x++) {
      const dx = Math.max(
        0,
        Math.min(
          depthMap.width - 1,
          Math.floor((x / p.width) * depthMap.width),
        ),
      );

      const dy = Math.max(
        0,
        Math.min(
          depthMap.height - 1,
          Math.floor((y / p.height) * depthMap.height),
        ),
      );

      const i = dy * depthMap.width + dx;
      let value = depthMap.values[i] ?? 0;

      if (invert) value = 1 - value;

      const gray = Math.round(value * 255);
      const pi = (y * p.width + x) * 4;

      p.pixels[pi] = gray;
      p.pixels[pi + 1] = gray;
      p.pixels[pi + 2] = gray;
      p.pixels[pi + 3] = 255;
    }
  }

  p.updatePixels();
}
