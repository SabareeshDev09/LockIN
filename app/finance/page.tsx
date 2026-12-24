import type { Metadata } from "next";
import { FinanceModule } from "@/components/modules/finance-module";

export const metadata: Metadata = {
  title: "Personal Finance",
};

export default function FinancePage() {
  return <FinanceModule />;
}
