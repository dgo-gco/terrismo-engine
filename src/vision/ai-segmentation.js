import { pipeline, RawImage } from "@huggingface/transformers";

let segmenterPromise = null;

async function getSegmenter() {
  if (!segmenterPromise) {
    segmenterPromise = pipeline(
      "image-segmentation",
      "Xenova/segformer-b0-finetuned-ade-512-512",
      {
        device: "wasm",
        dtype: "q8",

        progress_callback: (progress) => {
          console.log("SegFormer:", progress);
        },
      },
    ).catch((error) => {
      segmenterPromise = null;
      throw error;
    });
  }

  return segmenterPromise;
}

// Traducción semántica al vocabulario terrista.
const REGION_MAP = {
  sky: "sky",

  mountain: "mountain",
  hill: "mountain",
  rock: "mountain",
  cliff: "mountain",
  stone: "mountain",

  tree: "vegetation",
  grass: "vegetation",
  plant: "vegetation",
  field: "vegetation",
  flower: "vegetation",
  palm: "vegetation",

  building: "architecture",
  house: "architecture",
  skyscraper: "architecture",
  wall: "architecture",
  tower: "architecture",
  bridge: "architecture",
  windowpane: "architecture",
  door: "architecture",

  road: "ground",
  earth: "ground",
  sand: "ground",
  path: "ground",
  sidewalk: "ground",
  floor: "ground",
};

export function mapRegion(label) {
  const name = label.toLowerCase().trim();

  return REGION_MAP[name] ?? "other";
}

export async function segmentWithAI(source) {
  source.loadPixels();

  const width = source.width;
  const height = source.height;

  if (source.pixels.length !== width * height * 4) {
    throw new Error("El buffer de imagen no coincide con sus dimensiones");
  }

  const image = new RawImage(
    new Uint8ClampedArray(source.pixels),
    width,
    height,
    4,
  );

  console.log("[AI] Inicializando SegFormer");

  const segmenter = await getSegmenter();

  console.log("[AI] Modelo cargado", segmenter);
  console.log("[AI] Tipo:", typeof segmenter);
  console.log("[AI] Procesador:", segmenter.processor);
  console.log("[AI] Imagen:", image);

  console.log("[AI] Iniciando inferencia");

  const segments = await segmenter(image);

  console.log("[AI] Inferencia completada", segments);

  const labels = new Array(width * height).fill("other");

  const semanticLabels = new Array(width * height).fill("unknown");

  for (const segment of segments) {
    if (!segment.label || !segment.mask) continue;

    const region = mapRegion(segment.label);
    const mask = segment.mask;

    // Adaptar la máscara a las dimensiones
    // exactas de nuestra imagen.
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const mx = Math.min(
          mask.width - 1,
          Math.floor((x * mask.width) / width),
        );

        const my = Math.min(
          mask.height - 1,
          Math.floor((y * mask.height) / height),
        );

        const mi = (my * mask.width + mx) * mask.channels;

        if (mask.data[mi] > 127) {
          const index = y * width + x;

          labels[index] = region;
          semanticLabels[index] = segment.label;
        }
      }
    }
  }

  console.table(
    segments.map((segment) => ({
      object: segment.label,
      region: segment.label ? mapRegion(segment.label) : "other",
    })),
  );

  return {
    width,
    height,
    labels,
    semanticLabels,
    segments,
  };
}
