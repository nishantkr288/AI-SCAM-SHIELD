export const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export class ImageValidationError extends Error {
  constructor(code, message, statusCode = 400) {
    super(message);
    this.name = 'ImageValidationError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const matchesPng = (buf) =>
  buf.length >= 8 &&
  buf[0] === 0x89 &&
  buf[1] === 0x50 &&
  buf[2] === 0x4e &&
  buf[3] === 0x47 &&
  buf[4] === 0x0d &&
  buf[5] === 0x0a &&
  buf[6] === 0x1a &&
  buf[7] === 0x0a;

const matchesJpeg = (buf) =>
  buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;

const matchesWebp = (buf) =>
  buf.length >= 12 &&
  buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
  buf.subarray(8, 12).toString('ascii') === 'WEBP';

/**
 * Validates uploaded screenshot MIME type, size, and actual file magic bytes.
 */
export const validateScreenshotBuffer = (file) => {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new ImageValidationError(
      'INVALID_IMAGE',
      'Please upload a non-empty PNG, JPG, JPEG, or WEBP screenshot.'
    );
  }

  if (file.buffer.length > MAX_SCREENSHOT_BYTES) {
    throw new ImageValidationError(
      'IMAGE_TOO_LARGE',
      `Screenshot must not exceed ${Math.round(MAX_SCREENSHOT_BYTES / (1024 * 1024))} MB.`
    );
  }

  const mime = String(file.mimetype || '').toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(mime)) {
    throw new ImageValidationError(
      'UNSUPPORTED_IMAGE_TYPE',
      'Unsupported file format. Only PNG, JPG, JPEG, and WEBP images are allowed.'
    );
  }

  const validMagic =
    (mime === 'image/png' && matchesPng(file.buffer)) ||
    (mime === 'image/jpeg' && matchesJpeg(file.buffer)) ||
    (mime === 'image/webp' && matchesWebp(file.buffer));

  if (!validMagic) {
    throw new ImageValidationError(
      'INVALID_IMAGE_CONTENT',
      'Uploaded file contents do not match the declared image format.'
    );
  }

  return {
    mimeType: mime,
    sizeBytes: file.buffer.length,
  };
};
