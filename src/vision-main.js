import "./style.css";

import { createVisionLab } from "./vision/vision-lab.js";

const parameters = [
  ["brushSize", "Tamaño del gesto", 5, 50, 14],
  ["threshold", "Umbral de contorno", 10, 300, 90],
  ["paletteStrength", "Intensidad terrista", 0, 100, 85],
  ["pressure", "Presión", 10, 100, 65],
  ["erosion", "Erosión", 0, 100, 25],
];

document.getElementById("parameters").innerHTML = parameters
  .map(
    ([id, name, min, max, value]) => `
    <div class="parameter">
      <label for="${id}">
        ${name}
        <span id="${id}-value">${value}</span>
      </label>

      <input
        type="range"
        id="${id}"
        min="${min}"
        max="${max}"
        value="${value}"
      />
    </div>
  `,
  )
  .join("");

createVisionLab(document.getElementById("canvas-container"));
