import type { Metadata } from "next";
import { ProgressEngineView } from "@/components/modules/progress-engine-view";

export const metadata: Metadata = {
  title: "Progress Engine",
};

export default function ProgressPage() {
  return <ProgressEngineView />;
}
