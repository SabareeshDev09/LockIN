import type { Metadata } from "next";
import { MindModule } from "@/components/modules/mind-module";

export const metadata: Metadata = {
  title: "Mind & Discipline",
};

export default function DisciplinePage() {
  return <MindModule />;
}
