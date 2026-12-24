"use client";

import type { ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarNav } from "@/components/sidebar-nav";
import { MobileNav } from "@/components/mobile-nav";
import { ConnectivityBanner } from "@/components/pwa/connectivity-banner";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { useSidebar } from "@/hooks/use-sidebar";
import { useProfile } from "@/hooks/use-profile";
import { useAuth } from "@/components/auth/auth-provider";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { isCollapsed, toggle } = useSidebar();
  const { profile } = useProfile();
  const { user, signOut } = useAuth();

  const subtitle = user?.email ? user.email : `${profile.currentSemester} · Private`;

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background text-foreground">
        <SidebarNav
          isCollapsed={isCollapsed}
          onToggleCollapse={toggle}
          userName={profile.name}
          userSubtitle={subtitle}
          onSignOut={user ? () => void signOut() : undefined}
        />

        <div
          className={cn(
            "flex min-h-screen min-w-0 flex-col transition-[padding-left] duration-200 ease-out",
            isCollapsed ? "md:pl-[72px]" : "md:pl-[72px] lg:pl-[252px]"
          )}
        >
          <MobileNav userName={profile.name} />

          <main className="flex-1 w-full min-w-0 max-w-[1280px] mx-auto px-3.5 py-5 sm:px-6 lg:px-8 lg:py-8 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-10">
            <ConnectivityBanner />
            {children}
          </main>
          <InstallPrompt />
        </div>
      </div>
    </TooltipProvider>
  );
}
