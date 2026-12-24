import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center p-8 text-center">
          <p className="font-mono text-xs font-semibold tracking-widest text-accent">
            404
          </p>
          <h1 className="mt-2 text-xl font-semibold text-foreground">
            Module not found
          </h1>
          <p className="mt-2 text-sm text-muted">
            The route you requested does not exist inside LOCK IN.
          </p>
          <Button asChild size="sm" className="mt-6">
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Command Center
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
