const MAX_DIMENSION = 800;
const TARGET_MAX_BYTES = 300 * 1024;

export interface CompressedImageResult {
  dataUrl: string;
  sizeKb: number;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image file."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Unsupported or corrupted image file."));
    img.src = src;
  });
}

function estimateBase64Bytes(dataUrl: string): number {
  const base64 = dataUrl.split(",")[1] ?? "";
  return Math.ceil((base64.length * 3) / 4);
}

/**
 * Compresses an uploaded photo client-side into a JPEG data URI <= 300KB.
 * JPEG output guarantees universal browser rendering and jsPDF embedding compatibility.
 */
export async function compressImageToJpeg(
  file: File
): Promise<CompressedImageResult> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    throw new Error("Please upload a valid JPEG, PNG, or WebP photograph.");
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
  let width = Math.max(1, Math.round(img.width * scale));
  let height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas image processor is unavailable in this browser.");
  }

  const qualities = [0.82, 0.68, 0.54, 0.4, 0.28];

  for (let pass = 0; pass < 2; pass += 1) {
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of qualities) {
      const candidate = canvas.toDataURL("image/jpeg", quality);
      const bytes = estimateBase64Bytes(candidate);
      if (bytes <= TARGET_MAX_BYTES) {
        return {
          dataUrl: candidate,
          sizeKb: Math.max(1, Math.round(bytes / 1024)),
        };
      }
    }

    width = Math.max(240, Math.round(width * 0.7));
    height = Math.max(240, Math.round(height * 0.7));
  }

  throw new Error(
    "Image could not be compressed under 300KB. Please choose a smaller photo."
  );
}
