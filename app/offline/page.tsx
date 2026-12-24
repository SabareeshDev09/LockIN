import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff, ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Offline",
};

export default function OfflinePage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4">
      <div className="mb-6">
        <BrandMark />
      </div>
      <Card className="w-full max-w-md border-border-strong">
        <CardContent className="flex flex-col items-center p-8 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-warning/30 bg-warning/10 text-warning">
            <WifiOff className="h-5 w-5" />
          </div>
          <h1 className="text-lg font-semibold text-foreground">
            You&apos;re currently offline
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Any changes made while disconnected are safely queued on this device
            and will sync to your private Firestore database without duplicating
            records once connectivity returns.
          </p>
          <Button asChild size="sm" className="mt-6">
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              Open Cached Dashboard
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
