/**
 * Genera una URL optimizada de Cloudinary insertando `w_<width>,q_auto`
 * inmediatamente después de `/upload/`.
 * Si la URL no pertenece a Cloudinary o es nula, devuelve el valor seguro.
 */
export function getReceiptThumbnail(url, width = 200) {
  if (!url || typeof url !== 'string') {
    return null;
  }

  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return null;
  }

  const uploadSegment = '/upload/';
  const uploadIndex = trimmed.indexOf(uploadSegment);
  if (uploadIndex === -1) {
    return trimmed;
  }

  const numericWidth = Number(width);
  const safeWidth =
    Number.isFinite(numericWidth) && numericWidth > 0 ? Math.round(numericWidth) : 200;

  const before = trimmed.slice(0, uploadIndex + uploadSegment.length);
  const after = trimmed.slice(uploadIndex + uploadSegment.length);

  return `${before}w_${safeWidth},q_auto/${after}`;
}
