const TARGET_BYTES = 120 * 1024;
const QUALITY_LEVELS = [0.84, 0.76, 0.68, 0.6, 0.52, 0.44, 0.36, 0.28, 0.2];
const MAX_DIMENSIONS = [1200, 1000, 800, 640, 512];

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("फोटो compress करता आली नाही. दुसरी फोटो निवडा."));
    }, type, quality);
  });
}

export async function compressProfilePhoto(file) {
  if (!file?.type?.startsWith("image/")) {
    throw new Error("कृपया योग्य image file निवडा.");
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error("फोटो 15 MB पेक्षा लहान असावा.");
  }
  if (typeof createImageBitmap !== "function") {
    throw new Error("या browser मध्ये फोटो optimization उपलब्ध नाही. नवीन browser वापरून पाहा.");
  }

  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("फोटो compress करता आली नाही. पुन्हा प्रयत्न करा.");

    const outputType = "image/webp";
    let smallestBlob = null;

    for (const maxDimension of MAX_DIMENSIONS) {
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      for (const quality of QUALITY_LEVELS) {
        let blob = await canvasToBlob(canvas, outputType, quality);
        if (blob.type !== outputType) blob = await canvasToBlob(canvas, "image/jpeg", quality);
        if (!smallestBlob || blob.size < smallestBlob.size) smallestBlob = blob;
        if (blob.size <= TARGET_BYTES) {
          const extension = blob.type === "image/webp" ? "webp" : "jpg";
          return new File([blob], `profile-photo.${extension}`, {
            type: blob.type || "image/jpeg",
            lastModified: Date.now(),
          });
        }
      }
    }

    const extension = smallestBlob?.type === "image/webp" ? "webp" : "jpg";
    return new File([smallestBlob], `profile-photo.${extension}`, {
      type: smallestBlob?.type || "image/jpeg",
      lastModified: Date.now(),
    });
  } finally {
    bitmap.close?.();
  }
}
