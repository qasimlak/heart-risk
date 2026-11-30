import {
  AssessmentInputSchema,
  PREVENT_LIMITS,
  type AssessmentInput,
  type ModelPackage,
  type PreventNormalizedInput,
  type TimeHorizon,
} from "@heart-risk/model-schema";
import {
  loadVerifiedModelPackage,
  type PreventAssessmentResult,
} from "@heart-risk/risk-engine";
import { MODEL_INFO } from "./model-info";

export const ASSESSMENT_STORAGE_KEY = "heart-risk-latest-assessment";

export interface StoredAssessmentRecord {
  assessedAtIso: string;
  horizon: TimeHorizon;
  input: AssessmentInput;
  result: PreventAssessmentResult;
}

let cachedModelPromise: Promise<ModelPackage> | null = null;

export function resetCachedModelForTests(): void {
  cachedModelPromise = null;
}

export async function loadBrowserPreventModel(
  fetchImpl: typeof fetch = globalThis.fetch.bind(globalThis),
): Promise<ModelPackage> {
  if (!cachedModelPromise) {
    cachedModelPromise = (async () => {
      const response = await fetchImpl(MODEL_INFO.modelUrl, {
        method: "GET",
        cache: "default",
      });
      if (!response.ok) {
        throw new Error(
          `Failed to load verified model file (HTTP ${String(response.status)}).`,
        );
      }
      const rawJson = await response.text();
      return loadVerifiedModelPackage(rawJson, MODEL_INFO.expectedFileSha256);
    })().catch((err: unknown) => {
      cachedModelPromise = null;
      throw err;
    });
  }
  return cachedModelPromise;
}

export function saveStoredAssessment(record: StoredAssessmentRecord): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.setItem(
      ASSESSMENT_STORAGE_KEY,
      JSON.stringify(record),
    );
  } catch {
    // Ignore storage quota or private-mode restrictions; caller can still keep in-memory state
  }
}

export function clearStoredAssessment(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.removeItem(ASSESSMENT_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export function readStoredAssessment(): StoredAssessmentRecord | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(ASSESSMENT_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<StoredAssessmentRecord>;
    if (
      typeof parsed.assessedAtIso !== "string" ||
      (parsed.horizon !== "10yr" && parsed.horizon !== "30yr") ||
      parsed.result === undefined ||
      typeof parsed.result !== "object"
    ) {
      return null;
    }
    const inputCheck = AssessmentInputSchema.safeParse(parsed.input);
    if (!inputCheck.success) {
      return null;
    }
    return {
      assessedAtIso: parsed.assessedAtIso,
      horizon: parsed.horizon,
      input: inputCheck.data,
      result: parsed.result,
    };
  } catch {
    return null;
  }
}

export { PREVENT_LIMITS, type PreventNormalizedInput };
