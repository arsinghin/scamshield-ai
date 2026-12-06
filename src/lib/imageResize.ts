import { LIMITS } from '../config/constants.ts';

/** Compressed client-side screenshot ready for `/api/analyze`. */
export interface CompressedImage {
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  previewDataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}

/**
 * Resizes uploaded screenshots in the browser to at most 1600px on the longest side
 * and compresses them below 3.8 MB so payloads stay safely within Vercel's 4 MB cap.
 */
export async function compressScreenshot(file: File): Promise<CompressedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (PNG, JPEG, or WebP).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode the selected image.'));
    el.src = dataUrl;
  });

  let targetWidth = img.naturalWidth;
  let targetHeight = img.naturalHeight;
  if (targetWidth > LIMITS.MAX_IMAGE_DIMENSION_PX || targetHeight > LIMITS.MAX_IMAGE_DIMENSION_PX) {
    const ratio = Math.min(
      LIMITS.MAX_IMAGE_DIMENSION_PX / targetWidth,
      LIMITS.MAX_IMAGE_DIMENSION_PX / targetHeight
    );
    targetWidth = Math.max(1, Math.round(targetWidth * ratio));
    targetHeight = Math.max(1, Math.round(targetHeight * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const outputMime: CompressedImage['mimeType'] =
    file.type === 'image/png' && file.size < 800_000 ? 'image/png' : 'image/jpeg';

  let quality = 0.86;
  let outputDataUrl = canvas.toDataURL(outputMime, quality);
  while (outputDataUrl.length * 0.75 > LIMITS.MAX_IMAGE_CLIENT_BYTES && quality > 0.45) {
    quality -= 0.12;
    outputDataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  const commaIdx = outputDataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? outputDataUrl.slice(commaIdx + 1) : outputDataUrl;
  const sizeBytes = Math.round(base64.length * 0.75);
  if (sizeBytes > LIMITS.MAX_IMAGE_CLIENT_BYTES) {
    throw new Error('Image is still larger than 4 MB after compression. Try cropping the screenshot.');
  }

  const actualMime: CompressedImage['mimeType'] = outputDataUrl.startsWith('data:image/png')
    ? 'image/png'
    : 'image/jpeg';

  return {
    base64,
    mimeType: actualMime,
    previewDataUrl: outputDataUrl,
    width: targetWidth,
    height: targetHeight,
    sizeBytes,
  };
}
