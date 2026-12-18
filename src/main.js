import "./style.css";

import { PALETTE } from "./core/palette.js";
import { createStudio } from "./studio/studio.js";

const palette = document.getElementById("palette");

Object.entries(PALETTE).forEach(([name, color]) => {
  const button = document.createElement("button");

  button.className = "swatch";
  button.dataset.color = color;
  button.style.background = color;
  button.title = name;
  button.setAttribute("aria-label", name);

  if (name === "charcoal") {
    button.classList.add("active");
  }

  palette.appendChild(button);
});

const parameters = [
  ["pressure", "Presión", 0, 100, 65],
  ["tension", "Tensión", 0, 100, 60],
  ["density", "Densidad", 0, 100, 50],
  ["erosion", "Erosión", 0, 100, 30],
  ["depth", "Fractura", 1, 6, 3],
  ["contrast", "Contraste", 0, 100, 80],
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

createStudio(document.getElementById("canvas-container"));
