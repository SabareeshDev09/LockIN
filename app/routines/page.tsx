import type { Metadata } from "next";
import { RoutinesModule } from "@/components/modules/routines-module";

export const metadata: Metadata = {
  title: "Routines & Growth",
};

export default function RoutinesPage() {
  return <RoutinesModule />;
}
