import type { Metadata } from "next";
import { CareerModule } from "@/components/modules/career-module";

export const metadata: Metadata = {
  title: "Career Quest",
};

export default function CareerPage() {
  return <CareerModule />;
}
