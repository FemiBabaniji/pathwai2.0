"use client";

const MAX_FOUNDER_IMAGE_BYTES = 8 * 1024 * 1024;
const OUTPUT_SIZE = 512;
const OUTPUT_TYPE = "image/webp";
const OUTPUT_QUALITY = 0.86;

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read the selected image."));
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("The selected image could not be loaded."));
        return;
      }

      resolve(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The selected image could not be decoded."));
    image.src = source;
  });
}

export async function prepareFounderIdentityImageDataUrl(file: File) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Choose a PNG, JPEG, or WebP image.");
  }

  if (file.size > MAX_FOUNDER_IMAGE_BYTES) {
    throw new Error("Founder photos must be 8MB or smaller.");
  }

  const source = await readFileAsDataUrl(file);
  const image = await loadImage(source);
  const cropSide = Math.min(image.naturalWidth, image.naturalHeight);

  if (!cropSide) {
    throw new Error("The selected image is empty.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Image editing is not available in this browser.");
  }

  const sourceX = Math.max(0, Math.floor((image.naturalWidth - cropSide) / 2));
  const sourceY = Math.max(0, Math.floor((image.naturalHeight - cropSide) / 2));

  context.clearRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  context.drawImage(
    image,
    sourceX,
    sourceY,
    cropSide,
    cropSide,
    0,
    0,
    OUTPUT_SIZE,
    OUTPUT_SIZE,
  );

  return canvas.toDataURL(OUTPUT_TYPE, OUTPUT_QUALITY);
}
