"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { AuthScreen } from "@/components/auth/auth-screen";
import { Skeleton } from "@/components/ui/skeleton";

export function AuthGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { isConfigured, isLoading, user, isAuthorized } = useAuth();

  // Dedicated login and offline fallback routes bypass the auth spinner.
  if (pathname === "/login") {
    return <AuthScreen />;
  }
  if (pathname === "/offline") {
    return <>{children}</>;
  }

  // Local preview mode before Firebase env vars are added.
  if (!isConfigured) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm space-y-3 text-center">
          <Skeleton className="mx-auto h-10 w-10 rounded-xl" />
          <Skeleton className="mx-auto h-4 w-48" />
          <Skeleton className="mx-auto h-3 w-32" />
        </div>
      </div>
    );
  }

  // Strictly block unauthenticated or unauthorized access to all app views.
  if (!user || !isAuthorized) {
    return <AuthScreen />;
  }

  return <>{children}</>;
}
