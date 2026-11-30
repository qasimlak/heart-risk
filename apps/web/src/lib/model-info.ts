/**
 * Static metadata for the Version 1 AHA PREVENT Base model package served at /models/.
 * Parity against ml/models/prevent-base-v1.0.0.json and .sha256 is verified by Vitest.
 */
export const MODEL_INFO = {
  modelId: "aha-prevent-base",
  modelVersion: "1.0.0",
  publishedDate: "2024-02-06",
  lastReviewedDate: "2026-11-30",
  modelUrl: "/models/prevent-base-v1.0.0.json",
  expectedFileSha256:
    "148ab7b28bb5b317d13675e33e50590b1a3dfef1b620feb5255679e6ac3b29dd",
  expectedPayloadSha256:
    "5f63a9b65a71108df0a28df966e1576701a9530751663104415bda8b6732163f",
  citation:
    "Khan SS, Matsushita K, Sang Y, et al. Development and Validation of the American Heart Association's PREVENT Equations. Circulation. 2024;149(6):430-449.",
  doi: "10.1161/CIRCULATIONAHA.123.067626",
  referenceImplementation: "preventr 0.12.2 (MIT)",
} as const;

export const EMERGENCY_NOTICE_TEXT =
  "For chest pain, pressure or sudden breathlessness, call the local emergency number now. Do not use this tool.";
