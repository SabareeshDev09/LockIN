import type { Metadata } from "next";
import { BodyModule } from "@/components/modules/body-module";

export const metadata: Metadata = {
  title: "Body & Fitness",
};

export default function FitnessPage() {
  return <BodyModule />;
}
