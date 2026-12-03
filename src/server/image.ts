// Profile photos: JPEG or PNG only (the PDF renderer can't embed WebP).
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

/** The image type from its first bytes, or null when it isn't JPEG/PNG. */
export function sniffImage(buf: Uint8Array): "image/jpeg" | "image/png" | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length >= 8 && png.every((b, i) => buf[i] === b)) return "image/png";
  return null;
}
