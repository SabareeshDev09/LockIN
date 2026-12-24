import type { Metadata } from "next";
import { EnglishModule } from "@/components/modules/english-module";

export const metadata: Metadata = {
  title: "English Lab",
};

export default function EnglishPage() {
  return <EnglishModule />;
}
