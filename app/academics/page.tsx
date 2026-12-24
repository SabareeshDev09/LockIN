import type { Metadata } from "next";
import { AcademicsModule } from "@/components/modules/academics-module";

export const metadata: Metadata = {
  title: "Academics",
};

export default function AcademicsPage() {
  return <AcademicsModule />;
}
