import { pipeline, RawImage } from "@huggingface/transformers";

let depthEstimatorPromise = null;

async function getDepthEstimator() {
  if (!depthEstimatorPromise) {
    depthEstimatorPromise = pipeline(
      "depth-estimation",
      "onnx-community/depth-anything-v2-small",
      {
        device: "wasm",
        dtype: "q8",
        progress_callback: (progress) => {
          console.log("Depth Anything:", progress);
        },
      },
    ).catch((error) => {
      depthEstimatorPromise = null;
      throw error;
    });
  }

  return depthEstimatorPromise;
}

function normalizeArray(values) {
  let min = Infinity;
  let max = -Infinity;

  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }

  const range = max - min || 1;

  return values.map((v) => (v - min) / range);
}

export async function estimateDepth(source) {
  source.loadPixels();

  const width = source.width;
  const height = source.height;

  const image = new RawImage(
    new Uint8ClampedArray(source.pixels),
    width,
    height,
    4,
  ).rgb();

  console.log("[DEPTH] Inicializando modelo");

  const estimator = await getDepthEstimator();

  console.log("[DEPTH] Modelo cargado", estimator);
  console.log("[DEPTH] Iniciando inferencia");

  const output = await estimator(image);

  console.log("[DEPTH] Inferencia completada", output);

  // Intentamos soportar varias formas posibles de salida
  let rawValues = null;
  let mapWidth = width;
  let mapHeight = height;

  if (output.predicted_depth?.data) {
    rawValues = Array.from(output.predicted_depth.data);
    mapWidth = output.predicted_depth.dims?.[1] ?? width;
    mapHeight = output.predicted_depth.dims?.[0] ?? height;
  } else if (output.depth?.data) {
    rawValues = Array.from(output.depth.data);
    mapWidth = output.depth.width ?? width;
    mapHeight = output.depth.height ?? height;
  } else {
    throw new Error("No se encontró un mapa de profundidad utilizable.");
  }

  const normalized = normalizeArray(rawValues);

  return {
    width: mapWidth,
    height: mapHeight,
    values: normalized,
    raw: output,
  };
}

export function sampleDepth(
  depthMap,
  x,
  y,
  targetWidth,
  targetHeight,
  invert = false,
) {
  const dx = Math.max(
    0,
    Math.min(
      depthMap.width - 1,
      Math.floor((x / targetWidth) * depthMap.width),
    ),
  );

  const dy = Math.max(
    0,
    Math.min(
      depthMap.height - 1,
      Math.floor((y / targetHeight) * depthMap.height),
    ),
  );

  const i = dy * depthMap.width + dx;
  const value = depthMap.values[i] ?? 0;

  return invert ? 1 - value : value;
}
