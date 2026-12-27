// Downscale + re-encode a phone photo before upload. Field uploads over weak
// 4G are the main failure point for the media analyses; a 6–12 MB photo becomes
// ~200–500 KB, cutting upload time and failures dramatically. PDFs and other
// non-images pass through untouched.

async function fileToB64(f: Blob): Promise<string> {
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onloadend = () => resolve(String(r.result).split(",")[1] || "");
    r.readAsDataURL(f);
  });
}

export async function compressImage(
  file: File,
  maxDim = 1600,
  quality = 0.82,
): Promise<{ base64: string; mimeType: string }> {
  if (!file.type.startsWith("image/")) {
    // Not an image (e.g. a PDF quote) — send as-is.
    return { base64: await fileToB64(file), mimeType: file.type || "application/octet-stream" };
  }
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2d context");
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    const base64 = (canvas.toDataURL("image/jpeg", quality).split(",")[1] || "");
    if (!base64) throw new Error("encode failed");
    return { base64, mimeType: "image/jpeg" };
  } catch {
    // Any failure (unsupported codec, memory) → fall back to the original bytes.
    return { base64: await fileToB64(file), mimeType: file.type || "image/jpeg" };
  }
}
