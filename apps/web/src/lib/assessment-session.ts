import {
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

export interface StoredAssessmentRecord {
  assessedAtIso: string;
  horizon: TimeHorizon;
  input: AssessmentInput;
  result: PreventAssessmentResult;
}

let cachedModelPromise: Promise<ModelPackage> | null = null;
let inMemoryAssessment: StoredAssessmentRecord | null = null;
const assessmentListeners = new Set<() => void>();

function notifyAssessmentListeners(): void {
  for (const listener of assessmentListeners) {
    listener();
  }
}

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
  inMemoryAssessment = record;
  notifyAssessmentListeners();
}

export function clearStoredAssessment(): void {
  inMemoryAssessment = null;
  notifyAssessmentListeners();
}

export function readStoredAssessment(): StoredAssessmentRecord | null {
  return inMemoryAssessment;
}

export function subscribeAssessment(listener: () => void): () => void {
  assessmentListeners.add(listener);
  return () => {
    assessmentListeners.delete(listener);
  };
}

export { PREVENT_LIMITS, type PreventNormalizedInput };
