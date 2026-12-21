import { getCloudflareContext } from "@opennextjs/cloudflare";

export type StoredObject = {
  body: ReadableStream;
  httpMetadata?: { contentType?: string };
};

export type FileBucket = {
  put(
    key: string,
    value: ArrayBuffer | Uint8Array,
    options?: { httpMetadata?: { contentType?: string } },
  ): Promise<unknown>;
  get(key: string): Promise<StoredObject | null>;
  delete(key: string): Promise<void>;
};

export function getFileBucket(): FileBucket | null {
  const { env } = getCloudflareContext();
  return (env as unknown as { FILES?: FileBucket }).FILES ?? null;
}

/** Photo formats we accept, with the file extension used in storage keys. */
export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Most photos one product can keep in its auto-rotating gallery. */
export const MAX_PRODUCT_IMAGES = 12;

export const IMAGE_URL_PREFIX = "/api/images/";

export function imageKeyFromUrl(url: string): string | null {
  if (!url.startsWith(IMAGE_URL_PREFIX)) return null;
  const key = url.slice(IMAGE_URL_PREFIX.length);
  return isSafeImageKey(key) ? key : null;
}

export function isSafeImageKey(key: string): boolean {
  return (
    key.startsWith("products/") &&
    key.length > "products/".length &&
    key.length <= 200 &&
    !key.includes("..") &&
    !key.includes("//") &&
    !key.includes("\\")
  );
}

/** Check that the file bytes really match one of the accepted image formats. */
export function detectImageType(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return "image/gif";
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  const brand = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
  if (brand === "ftyp" && bytes.length >= 16) {
    const sub = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (sub === "avif" || sub === "avis") return "image/avif";
  }
  return null;
}
