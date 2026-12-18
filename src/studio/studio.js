import p5 from "p5";

import { PALETTE as C } from "../core/palette.js";
import { renderElement } from "./renderer.js";

export function createStudio(container) {
  const elements = [];
  let points = [];

  const state = {
    tool: "sierra",
    color: C.charcoal,
    pressure: 0.65,
    tension: 0.6,
    density: 0.5,
    erosion: 0.3,
    depth: 3,
    contrast: 0.8,
  };

  const polygonTools = ["mass", "fracture"];

  const tools = [
    "sierra",
    "sedimentario",
    "espinoso",
    "erosionado",
    "viento",
    "acero",
    "mass",
    "fracture",
  ];

  return new p5((p) => {
    function commit() {
      const minimum = polygonTools.includes(state.tool) ? 3 : 2;

      if (points.length < minimum) return;

      elements.push({
        tool: state.tool,
        points: points.map((pt) => [...pt]),
        options: { ...state },
        seed: Math.floor(Math.random() * 1000000),
      });

      points = [];
      p.redraw();
    }

    function undo() {
      if (points.length) {
        points.pop();
      } else {
        elements.pop();
      }

      p.redraw();
    }

    function saveProject() {
      p.saveJSON(
        {
          version: "0.1",
          width: p.width,
          height: p.height,
          elements,
        },
        "terrismo-project.json",
      );
    }

    function exportImage() {
      const draft = points;

      // Ocultar vértices durante la exportación.
      points = [];

      p.draw();
      p.saveCanvas("terrismo-artwork", "png");

      points = draft;
      p.redraw();
    }

    function bindControls() {
      document.querySelectorAll("[data-tool]").forEach((button) => {
        button.addEventListener("click", () => {
          state.tool = button.dataset.tool;
          points = [];

          document.querySelectorAll("[data-tool]").forEach((b) => {
            b.classList.toggle("active", b.dataset.tool === state.tool);
          });

          p.redraw();
        });
      });

      document.querySelectorAll("[data-color]").forEach((button) => {
        button.addEventListener("click", () => {
          state.color = button.dataset.color;

          document.querySelectorAll("[data-color]").forEach((b) => {
            b.classList.toggle("active", b.dataset.color === state.color);
          });
        });
      });

      const parameters = [
        "pressure",
        "tension",
        "density",
        "erosion",
        "depth",
        "contrast",
      ];

      parameters.forEach((key) => {
        const input = document.getElementById(key);
        const output = document.getElementById(`${key}-value`);

        input.addEventListener("input", () => {
          const value = Number(input.value);

          state[key] = key === "depth" ? value : value / 100;

          output.textContent = input.value;
        });
      });

      document.getElementById("commit").onclick = commit;

      document.getElementById("undo").onclick = undo;

      document.getElementById("clear").onclick = () => {
        if (!window.confirm("¿Borrar la composición?")) return;

        elements.length = 0;
        points = [];
        p.redraw();
      };

      document.getElementById("export").onclick = exportImage;

      document.getElementById("save").onclick = saveProject;

      document.getElementById("load").onchange = async (event) => {
        const file = event.target.files[0];

        if (!file) return;

        try {
          const project = JSON.parse(await file.text());

          if (project.version !== "0.1" || !Array.isArray(project.elements)) {
            throw new Error("Formato incompatible");
          }

          const valid = project.elements.every(
            (el) =>
              tools.includes(el.tool) &&
              Array.isArray(el.points) &&
              el.points.length >= (polygonTools.includes(el.tool) ? 3 : 2) &&
              el.points.every(
                (pt) =>
                  Array.isArray(pt) &&
                  pt.length === 2 &&
                  pt.every(Number.isFinite),
              ) &&
              el.options &&
              Number.isFinite(el.seed),
          );

          if (!valid) {
            throw new Error("Proyecto inválido");
          }

          elements.length = 0;
          elements.push(...project.elements);

          points = [];
          p.redraw();
        } catch (error) {
          alert(error.message);
        } finally {
          event.target.value = "";
        }
      };
    }

    p.setup = () => {
      const canvas = p.createCanvas(900, 700);

      canvas.parent(container);

      p.pixelDensity(2);
      p.noLoop();

      bindControls();

      canvas.mousePressed(() => {
        const x = p.mouseX;
        const y = p.mouseY;

        if (x >= 0 && x <= p.width && y >= 0 && y <= p.height) {
          points.push([x, y]);
          p.redraw();
        }
      });
    };

    p.draw = () => {
      p.background(C.limestone);

      // Fondo reproducible.
      p.randomSeed(42);
      p.noStroke();

      for (let i = 0; i < 12000; i++) {
        p.fill(80, 65, 45, p.random(2, 12));

        p.circle(p.random(p.width), p.random(p.height), p.random(0.5, 2));
      }

      // Renderizar las capas de la obra.
      elements.forEach((element) => {
        renderElement(p, element);
      });

      // Visualizar trayectoria en construcción.
      p.push();

      p.noFill();
      p.stroke(state.color);
      p.strokeWeight(1.5);

      p.beginShape();

      points.forEach(([x, y]) => {
        p.vertex(x, y);
      });

      if (polygonTools.includes(state.tool) && points.length >= 3) {
        p.endShape(p.CLOSE);
      } else {
        p.endShape();
      }

      points.forEach(([x, y]) => {
        p.fill(C.limestone);
        p.stroke(state.color);
        p.circle(x, y, 7);
      });

      p.pop();

      document.getElementById("status").textContent =
        `${elements.length} elementos · ${points.length} vértices`;
    };

    p.keyPressed = (event) => {
      const tag = document.activeElement?.tagName;

      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(tag)) {
        return;
      }

      if (p.keyCode === p.ENTER) {
        commit();
        return false;
      }

      if (p.keyCode === p.ESCAPE) {
        points = [];
        p.redraw();
      }

      if (p.keyCode === p.BACKSPACE) {
        undo();
        return false;
      }
    };
  });
}
