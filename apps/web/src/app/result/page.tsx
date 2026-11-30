import type { Metadata } from "next";
import { ResultView } from "@/components/ResultView";

export const metadata: Metadata = {
  title: "Assessment result",
  description:
    "Educational cardiovascular risk estimate, 100-person icon array, contributing factors, and printable summary.",
};

export default function ResultPage() {
  return <ResultView />;
}
