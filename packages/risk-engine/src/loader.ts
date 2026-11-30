import {
  ModelIntegrityError,
  ModelPackageSchema,
  parseAndVerifyModelPackage,
  type ModelPackage,
} from "@heart-risk/model-schema";

export { ModelIntegrityError };

/**
 * Parses and verifies a serialized AHA PREVENT JSON model package in the browser
 * (or test environment) before any risk calculation runs.
 */
export async function loadVerifiedModelPackage(
  rawJson: string,
  expectedFileSha256?: string,
): Promise<ModelPackage> {
  if (expectedFileSha256 !== undefined) {
    return parseAndVerifyModelPackage(rawJson, expectedFileSha256);
  }
  return parseAndVerifyModelPackage(rawJson);
}

/**
 * Validates an already-deserialized model object against ModelPackageSchema.
 * Prefer `loadVerifiedModelPackage` whenever loading serialized JSON so SHA-256 checksums are checked.
 */
export function assertModelPackageStructure(candidate: unknown): ModelPackage {
  return ModelPackageSchema.parse(candidate);
}
