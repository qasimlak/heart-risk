import { ModelPackageSchema, type ModelPackage } from "./model-package.js";

const SHA256_HEX_PATTERN = /^[a-f0-9]{64}$/;

/**
 * Thrown when model JSON fails SHA-256 verification or schema validation.
 */
export class ModelIntegrityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ModelIntegrityError";
  }
}

function sortJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonValue);
  }
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      const child = record[key];
      if (child !== undefined) {
        sorted[key] = sortJsonValue(child);
      }
    }
    return sorted;
  }
  return value;
}

/**
 * Produces deterministic key-sorted JSON so payload hashing does not depend
 * on property insertion order or whitespace.
 */
export function canonicalizeJson(value: unknown): string {
  return JSON.stringify(sortJsonValue(value));
}

/**
 * Computes lowercase hexadecimal SHA-256 using the standard Web Crypto API
 * (supported natively in both modern browsers and Node.js).
 */
export async function sha256Hex(input: string | Uint8Array): Promise<string> {
  const bytes =
    typeof input === "string"
      ? new TextEncoder().encode(input)
      : new Uint8Array(input);
  const digestBuffer = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digestBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Verifies that input bytes or string match the expected 64-char SHA-256 hex digest.
 */
export async function verifySha256Hex(
  input: string | Uint8Array,
  expectedHex: string,
): Promise<boolean> {
  const normalized = expectedHex.trim().toLowerCase();
  if (!SHA256_HEX_PATTERN.test(normalized)) {
    return false;
  }
  const actual = await sha256Hex(input);
  let mismatch = 0;
  for (let i = 0; i < actual.length; i += 1) {
    mismatch |= actual.charCodeAt(i) ^ normalized.charCodeAt(i);
  }
  return mismatch === 0;
}

/**
 * Computes the canonical payload digest for a model package (excluding the
 * embedded `checksum` property).
 */
export async function computeModelPayloadDigest(
  pkgWithoutChecksum: Omit<ModelPackage, "checksum">,
): Promise<string> {
  return sha256Hex(canonicalizeJson(pkgWithoutChecksum));
}

/**
 * Parses a JSON string into a validated `ModelPackage` and verifies:
 * 1. Optional raw file SHA-256 digest (if `expectedFileSha256` is supplied).
 * 2. Strict `ModelPackageSchema` conformity.
 * 3. Embedded canonical payload SHA-256 checksum matching `pkg.checksum.digest`.
 */
export async function parseAndVerifyModelPackage(
  rawJson: string,
  expectedFileSha256?: string,
): Promise<ModelPackage> {
  if (expectedFileSha256 !== undefined) {
    const fileOk = await verifySha256Hex(rawJson, expectedFileSha256);
    if (!fileOk) {
      throw new ModelIntegrityError(
        "Model file SHA-256 checksum verification failed.",
      );
    }
  }

  let parsedUnknown: unknown;
  try {
    parsedUnknown = JSON.parse(rawJson);
  } catch (err) {
    throw new ModelIntegrityError(
      `Model package is not valid JSON: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  const validated = ModelPackageSchema.safeParse(parsedUnknown);
  if (!validated.success) {
    throw new ModelIntegrityError(
      `Model package failed schema validation: ${validated.error.message}`,
    );
  }

  const { checksum, ...payload } = validated.data;
  const payloadCanonical = canonicalizeJson(payload);
  const payloadOk = await verifySha256Hex(payloadCanonical, checksum.digest);
  if (!payloadOk) {
    throw new ModelIntegrityError(
      "Model package internal payload checksum mismatch.",
    );
  }

  return validated.data;
}
