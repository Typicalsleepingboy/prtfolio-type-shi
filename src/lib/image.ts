import sharp from 'sharp';

const MAX_RAW_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_OPTIMIZED_BYTES = 280 * 1024;
const ALLOWED_FORMATS = new Set(['png', 'jpeg', 'webp']);
const WEBP_DATA_URI_PATTERN = /^data:image\/webp;base64,([A-Za-z0-9+/=]+)$/;

export interface OptimizedBanner {
  base64: string;
  width: number;
  height: number;
  bytes: number;
}

export class InvalidImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidImageError';
  }
}

export async function optimizeBannerToBase64(input: Buffer): Promise<OptimizedBanner> {
  if (!input || input.byteLength === 0) {
    throw new InvalidImageError('Banner image file is required.');
  }
  if (input.byteLength > MAX_RAW_UPLOAD_BYTES) {
    throw new InvalidImageError('Banner image exceeds the 5 MB upload limit.');
  }

  let metadata;
  try {
    metadata = await sharp(input, { limitInputPixels: 25_000_000 }).metadata();
  } catch {
    throw new InvalidImageError('File is not a valid raster image.');
  }

  if (!metadata.format || !ALLOWED_FORMATS.has(metadata.format)) {
    throw new InvalidImageError('Only PNG, JPEG, and WebP images are supported.');
  }

  const encode = async (quality: number, maxWidth: number, maxHeight: number) => {
    return sharp(input, { limitInputPixels: 25_000_000 })
      .rotate()
      .resize({
        width: maxWidth,
        height: maxHeight,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality, effort: 4 })
      .toBuffer({ resolveWithObject: true });
  };

  let output = await encode(76, 1200, 675);
  if (output.data.byteLength > MAX_OPTIMIZED_BYTES) {
    output = await encode(62, 1024, 576);
  }
  if (output.data.byteLength > MAX_OPTIMIZED_BYTES) {
    output = await encode(52, 900, 506);
  }

  return {
    base64: `data:image/webp;base64,${output.data.toString('base64')}`,
    width: output.info.width,
    height: output.info.height,
    bytes: output.data.byteLength,
  };
}

export function decodeWebpDataUri(dataUri: string): Buffer | null {
  const match = WEBP_DATA_URI_PATTERN.exec(dataUri);
  if (!match?.[1]) return null;
  return Buffer.from(match[1], 'base64');
}
