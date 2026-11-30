import type { Metadata } from "next";
import { AssessmentFlow } from "@/components/AssessmentFlow";

export const metadata: Metadata = {
  title: "Guided assessment",
  description:
    "Three-step cardiovascular risk assessment calculated locally inside your browser.",
};

export default function AssessPage() {
  return <AssessmentFlow />;
}
