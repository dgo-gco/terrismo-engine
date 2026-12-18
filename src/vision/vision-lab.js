import p5 from "p5";

import { detectEdges, renderEdgeMap } from "./edge-detection.js";

import { renderQuantization, renderTerrismo } from "./interpreter.js";

import {
  segmentImage,
  renderSegmentationMap,
  smoothSegmentation,
} from "./semantic-segmentation.js";

import { renderSemanticTerrismo } from "./semantic-interpreter.js";

import { segmentWithAI } from "./ai-segmentation.js";
import { estimateDepth } from "./ai-depth.js";
import { renderDepthMap } from "./depth-renderer.js";
import { renderPainterlyTerrismo } from "./painterly-renderer.js";

export function createVisionLab(container) {
  return new p5((p) => {
    // ========================================
    // STATE
    // ========================================

    let source = null;
    let edges = null;
    let seed = 42;

    let segmentation = null;
    let aiSegmentation = null;
    let depthMap = null;

    let analyzing = false;
    let analyzingDepth = false;

    let referenceVersion = 0;
    let loadRequest = 0;

    const state = {
      mode: "semantic",
      brushSize: 14,
      threshold: 90,
      paletteStrength: 0.85,
      pressure: 0.65,
      erosion: 0.25,
      emotion: "neutral",
    };

    // ========================================
    // REFERENCE IMAGE
    // ========================================

    function loadReference(file) {
      const request = ++loadRequest;

      const url = URL.createObjectURL(file);
      const image = new Image();

      image.onload = () => {
        try {
          // Ignorar cargas de imágenes anteriores.
          if (request !== loadRequest) return;

          const originalWidth = image.naturalWidth;
          const originalHeight = image.naturalHeight;

          // Conservar la relación de aspecto.
          const scale = Math.min(900 / originalWidth, 700 / originalHeight, 1);

          const width = Math.max(1, Math.round(originalWidth * scale));

          const height = Math.max(1, Math.round(originalHeight * scale));

          // Invalidar análisis anteriores.
          referenceVersion++;

          aiSegmentation = null;
          depthMap = null;
          segmentation = null;
          edges = null;

          // Sincronizar dimensiones del canvas.
          p.pixelDensity(1);
          p.resizeCanvas(width, height, true);

          if (source) source.remove();

          source = p.createGraphics(width, height);
          source.pixelDensity(1);

          source.background("#DED4BC");

          source.drawingContext.drawImage(
            image,
            0,
            0,
            originalWidth,
            originalHeight,
            0,
            0,
            width,
            height,
          );

          source.loadPixels();

          // Edge detection.
          edges = detectEdges(source);

          // Segmentación heurística.
          segmentation = smoothSegmentation(segmentImage(source, edges), 3, 2);

          console.table({
            originalWidth,
            originalHeight,
            canvasWidth: p.width,
            canvasHeight: p.height,
            sourceWidth: source.width,
            sourceHeight: source.height,
            bufferLength: source.pixels.length,
            expectedLength: width * height * 4,
            referenceVersion,
          });

          p.redraw();
        } catch (error) {
          console.error("[REFERENCE]", error);
          alert(`Error de referencia: ${error.message}`);
        } finally {
          URL.revokeObjectURL(url);
        }
      };

      image.onerror = () => {
        URL.revokeObjectURL(url);

        if (request === loadRequest) {
          alert("No se pudo cargar la imagen.");
        }
      };

      image.src = url;
    }

    // ========================================
    // AI SEMANTIC SEGMENTATION — SEGFORMER
    // ========================================

    async function analyzeWithAI() {
      if (!source || analyzing) return;

      const version = referenceVersion;

      analyzing = true;

      const button = document.getElementById("analyze-ai");

      button.disabled = true;
      button.textContent = "Analizando imagen...";

      try {
        console.log("[SEGMENTATION] Iniciando análisis");

        const result = await segmentWithAI(source);

        // Ignorar resultados de imágenes anteriores.
        if (version !== referenceVersion) return;

        aiSegmentation = result;

        state.mode = "ai-segmentation";

        document.getElementById("mode").value = "ai-segmentation";

        console.log("[SEGMENTATION] Análisis completado", aiSegmentation);

        p.redraw();
      } catch (error) {
        console.error("[SEGMENTATION]", error);
        console.error(error.stack);

        if (version === referenceVersion) {
          alert(`Error de segmentación: ${error.message}`);
        }
      } finally {
        analyzing = false;

        button.disabled = false;
        button.textContent = "Analizar con SegFormer";
      }
    }

    // ========================================
    // AI DEPTH ESTIMATION — DEPTH ANYTHING
    // ========================================

    async function analyzeDepth() {
      if (!source || analyzingDepth) return;

      const version = referenceVersion;

      analyzingDepth = true;

      const button = document.getElementById("analyze-depth");

      button.disabled = true;
      button.textContent = "Analizando profundidad...";

      try {
        console.log("[DEPTH] Iniciando análisis");

        const result = await estimateDepth(source);

        // Ignorar resultados de imágenes anteriores.
        if (version !== referenceVersion) return;

        depthMap = result;

        state.mode = "depth";

        document.getElementById("mode").value = "depth";

        console.log("[DEPTH] Análisis completado");

        console.table({
          width: depthMap.width,
          height: depthMap.height,
          values: depthMap.values.length,
          expected: depthMap.width * depthMap.height,
        });

        p.redraw();
      } catch (error) {
        console.error("[DEPTH]", error);
        console.error(error.stack);

        if (version === referenceVersion) {
          alert(`Error de profundidad: ${error.message}`);
        }
      } finally {
        analyzingDepth = false;

        button.disabled = false;
        button.textContent = "Analizar profundidad";
      }
    }

    // ========================================
    // SETUP
    // ========================================

    p.setup = () => {
      p.pixelDensity(1);

      const canvas = p.createCanvas(900, 700);
      canvas.parent(container);

      p.noLoop();

      // Importar referencia.
      document
        .getElementById("reference")
        .addEventListener("change", (event) => {
          const file = event.target.files[0];

          if (file) loadReference(file);
        });

      // Modos de visualización.
      const modeSelect = document.getElementById("mode");

      state.mode = modeSelect.value || state.mode;

      modeSelect.addEventListener("change", (event) => {
        state.mode = event.target.value;
        p.redraw();
      });

      // NUEVO — Intención emocional.
      const emotionSelect = document.getElementById("emotion");

      state.emotion = emotionSelect.value;

      emotionSelect.addEventListener("change", (event) => {
        state.emotion = event.target.value;
        p.redraw();
      });

      // Parámetros pictóricos.
      const controls = [
        ["brushSize", 1],
        ["threshold", 1],
        ["paletteStrength", 100],
        ["pressure", 100],
        ["erosion", 100],
      ];

      controls.forEach(([key, divisor]) => {
        const input = document.getElementById(key);
        const output = document.getElementById(`${key}-value`);

        state[key] = Number(input.value) / divisor;

        input.addEventListener("change", () => {
          state[key] = Number(input.value) / divisor;

          output.textContent = input.value;

          p.redraw();
        });
      });

      // Nueva interpretación.
      document.getElementById("regenerate").onclick = () => {
        seed++;
        p.redraw();
      };

      // Exportar PNG.
      document.getElementById("export").onclick = () => {
        if (!source) return;

        p.saveCanvas(`terrismo-${state.mode}-${seed}`, "png");
      };

      // SegFormer.
      document.getElementById("analyze-ai").onclick = analyzeWithAI;

      // Depth Anything.
      document.getElementById("analyze-depth").onclick = analyzeDepth;
    };

    // ========================================
    // RENDERING
    // ========================================

    p.draw = () => {
      p.background("#DED4BC");

      // Estado inicial sin referencia.
      if (!source) {
        p.fill("#292B2B");
        p.noStroke();
        p.textAlign(p.CENTER, p.CENTER);
        p.textSize(18);

        p.text("Importa una imagen de referencia", p.width / 2, p.height / 2);

        return;
      }

      switch (state.mode) {
        // ------------------------------------
        // ORIGINAL
        // ------------------------------------

        case "original":
          p.image(source, 0, 0);
          break;

        // ------------------------------------
        // COLOR QUANTIZATION
        // ------------------------------------

        case "palette":
          renderQuantization(p, source, state.paletteStrength);
          break;

        // ------------------------------------
        // EDGE DETECTION
        // ------------------------------------

        case "edges":
          if (edges) {
            renderEdgeMap(p, edges, state.threshold);
          } else {
            p.image(source, 0, 0);
          }
          break;

        // ------------------------------------
        // BASIC TERRISMO
        // ------------------------------------

        case "terrismo":
          if (edges) {
            renderTerrismo(p, source, edges, {
              ...state,
              seed,
            });
          } else {
            p.image(source, 0, 0);
          }
          break;

        // ------------------------------------
        // HEURISTIC SEGMENTATION
        // ------------------------------------

        case "segmentation":
          if (segmentation) {
            renderSegmentationMap(p, segmentation);
          } else {
            p.image(source, 0, 0);
          }
          break;

        // ------------------------------------
        // SEMANTIC TERRISMO
        // ------------------------------------

        case "semantic":
          if (segmentation && edges) {
            renderSemanticTerrismo(p, source, edges, segmentation, depthMap, {
              ...state,
              seed,
            });
          } else {
            p.image(source, 0, 0);
          }
          break;

        // ------------------------------------
        // AI SEGMENTATION — SEGFORMER
        // ------------------------------------

        case "ai-segmentation":
          if (aiSegmentation) {
            renderSegmentationMap(p, aiSegmentation);
          } else {
            p.image(source, 0, 0);
          }
          break;

        // ------------------------------------
        // AI DEPTH — DEPTH ANYTHING
        // ------------------------------------

        case "depth":
          if (depthMap) {
            renderDepthMap(p, depthMap, false);
          } else {
            p.image(source, 0, 0);
          }
          break;

        // ------------------------------------
        // AI TERRISMO
        // Segmentation + Edges + Depth
        // ------------------------------------

        case "ai-terrismo":
          if (aiSegmentation && edges) {
            renderSemanticTerrismo(p, source, edges, aiSegmentation, depthMap, {
              ...state,
              seed,
            });
          } else {
            p.image(source, 0, 0);
          }
          break;

        case "painterly":
          if (aiSegmentation && edges) {
            renderPainterlyTerrismo(
              p,
              source,
              edges,
              aiSegmentation,
              depthMap,
              {
                ...state,
                seed,
              },
            );
          } else {
            p.image(source, 0, 0);
          }
          break;

        // ------------------------------------
        // FALLBACK
        // ------------------------------------

        default:
          p.image(source, 0, 0);
          break;
      }
    };
  });
}
