"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import {
  MODULE_MAP,
  PRIMARY_NAV_IDS,
  SYSTEM_NAV_IDS,
} from "@/lib/constants/navigation";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/brand-mark";
import { ModuleIcon } from "@/components/module-icon";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";

interface SidebarNavProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  userName: string;
  userSubtitle: string;
  onSignOut?: () => void;
}

export function SidebarNav({
  isCollapsed,
  onToggleCollapse,
  userName,
  userSubtitle,
  onSignOut,
}: SidebarNavProps) {
  const pathname = usePathname();
  const initial = userName.trim().charAt(0).toUpperCase() || "S";

  const renderNavItem = (id: (typeof PRIMARY_NAV_IDS)[number]) => {
    const item = MODULE_MAP[id];
    const isActive =
      item.href === "/"
        ? pathname === "/"
        : pathname === item.href || pathname.startsWith(`${item.href}/`);

    const link = (
      <Link
        key={item.id}
        href={item.href}
        title={item.label}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "group relative flex items-center gap-3 rounded-xl py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
          isActive
            ? "bg-card-elevated text-foreground border border-border-strong"
            : "border border-transparent text-muted hover:bg-card/80 hover:text-foreground",
          isCollapsed ? "justify-center px-0" : "justify-center px-0 lg:justify-start lg:px-3"
        )}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-accent"
          />
        )}
        <ModuleIcon
          name={item.icon}
          className={cn(
            "h-[18px] w-[18px] shrink-0 transition-colors",
            isActive ? "text-accent" : "text-muted-subtle group-hover:text-foreground"
          )}
          strokeWidth={isActive ? 2.1 : 1.75}
        />
        <span
          className={cn(
            "truncate transition-opacity duration-150",
            isCollapsed ? "hidden" : "hidden lg:inline"
          )}
        >
          {item.label}
        </span>
      </Link>
    );

    if (isCollapsed) {
      return (
        <Tooltip key={item.id} delayDuration={80}>
          <TooltipTrigger asChild>{link}</TooltipTrigger>
          <TooltipContent side="right">{item.label}</TooltipContent>
        </Tooltip>
      );
    }

    return link;
  };

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className={cn(
        "hidden md:flex fixed inset-y-0 left-0 z-30 flex-col border-r border-border bg-surface transition-[width] duration-200 ease-out",
        isCollapsed ? "w-[72px]" : "md:w-[72px] lg:w-[252px]"
      )}
    >
      {/* Header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-border/80 px-4",
          isCollapsed ? "justify-center px-2" : "justify-center lg:justify-between lg:px-5 px-2"
        )}
      >
        <Link
          href="/"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 rounded-xl"
          aria-label="LOCK IN Dashboard"
        >
          <span className={cn(isCollapsed ? "inline-flex" : "hidden lg:inline-flex")}>
            <BrandMark collapsed={isCollapsed} />
          </span>
          <span className={cn(isCollapsed ? "hidden" : "inline-flex lg:hidden")}>
            <BrandMark collapsed />
          </span>
        </Link>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn(
            "hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-subtle transition-colors hover:bg-card-elevated hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 cursor-pointer",
            isCollapsed && "lg:hidden"
          )}
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Expand button when collapsed */}
      {isCollapsed && (
        <div className="hidden lg:flex justify-center pt-3">
          <Tooltip delayDuration={80}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Expand sidebar"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 cursor-pointer"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">Expand sidebar</TooltipContent>
          </Tooltip>
        </div>
      )}

      {/* Navigation items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          <p
            className={cn(
              "px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-subtle",
              isCollapsed ? "hidden" : "hidden lg:block"
            )}
          >
            Life OS
          </p>
          {PRIMARY_NAV_IDS.map(renderNavItem)}
        </div>

        <div className="space-y-1">
          <Separator className="mb-3 bg-border/70" />
          <p
            className={cn(
              "px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-subtle",
              isCollapsed ? "hidden" : "hidden lg:block"
            )}
          >
            System
          </p>
          {SYSTEM_NAV_IDS.map(renderNavItem)}
        </div>
      </nav>

      {/* Owner footer */}
      <div className="border-t border-border/80 p-3 space-y-1.5">
        <Link
          href="/profile"
          title={`${userName} — Profile`}
          className={cn(
            "flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
            isCollapsed ? "justify-center" : "justify-center lg:justify-start"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent-soft text-xs font-bold text-accent">
            {initial}
          </div>
          <div
            className={cn(
              "min-w-0 flex-1",
              isCollapsed ? "hidden" : "hidden lg:block"
            )}
          >
            <p className="truncate text-xs font-semibold text-foreground">
              {userName}
            </p>
            <p className="truncate text-[11px] text-muted-subtle">
              {userSubtitle}
            </p>
          </div>
        </Link>

        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            title="Sign Out"
            aria-label="Sign out"
            className={cn(
              "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-muted-subtle transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer",
              isCollapsed ? "justify-center px-0" : "justify-center px-0 lg:justify-start lg:px-3"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className={cn(isCollapsed ? "hidden" : "hidden lg:inline")}>
              Sign Out
            </span>
          </button>
        )}
      </div>
    </aside>
  );
}
