"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal, Lock } from "lucide-react";
import {
  MOBILE_BOTTOM_NAV_IDS,
  MODULE_MAP,
  PRIMARY_NAV_IDS,
  SYSTEM_NAV_IDS,
} from "@/lib/constants/navigation";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/brand-mark";
import { ModuleIcon } from "@/components/module-icon";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

interface MobileNavProps {
  userName: string;
}

export function MobileNav({ userName }: MobileNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const overflowIds = PRIMARY_NAV_IDS.filter(
    (id) => !MOBILE_BOTTOM_NAV_IDS.includes(id)
  );

  const isAnyOverflowActive = [...overflowIds, ...SYSTEM_NAV_IDS].some((id) => {
    const href = MODULE_MAP[id].href;
    return pathname === href || pathname.startsWith(`${href}/`);
  });

  const renderSheetLink = (id: (typeof PRIMARY_NAV_IDS)[number]) => {
    const item = MODULE_MAP[id];
    const isActive =
      item.href === "/"
        ? pathname === "/"
        : pathname === item.href || pathname.startsWith(`${item.href}/`);

    return (
      <Link
        key={item.id}
        href={item.href}
        onClick={() => setOpen(false)}
        className={cn(
          "flex items-center gap-3 rounded-xl border px-3.5 py-3 text-sm font-medium transition-colors",
          isActive
            ? "border-border-strong bg-card-elevated text-foreground"
            : "border-transparent bg-surface/60 text-muted hover:bg-card-elevated hover:text-foreground"
        )}
      >
        <ModuleIcon
          name={item.icon}
          className={cn(
            "h-4 w-4 shrink-0",
            isActive ? "text-accent" : "text-muted-subtle"
          )}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate leading-tight">{item.label}</p>
          <p className="truncate text-[11px] font-normal text-muted-subtle">
            {item.milestoneTag}
          </p>
        </div>
      </Link>
    );
  };

  return (
    <>
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-md md:hidden">
        <Link href="/" className="focus-visible:outline-none">
          <BrandMark />
        </Link>
        <Link
          href="/profile"
          aria-label={`Open profile for ${userName}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted"
        >
          <Lock className="h-3 w-3 text-accent" />
          <span>{userName}</span>
        </Link>
      </header>

      {/* Mobile bottom bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur-lg md:hidden safe-pb"
      >
        <div className="grid grid-cols-5 items-center px-2 pt-1.5">
          {MOBILE_BOTTOM_NAV_IDS.map((id) => {
            const item = MODULE_MAP[id];
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-medium transition-colors min-h-[52px]",
                  isActive ? "text-accent" : "text-muted-subtle hover:text-foreground"
                )}
              >
                <ModuleIcon
                  name={item.icon}
                  className="h-[19px] w-[19px]"
                  strokeWidth={isActive ? 2.2 : 1.75}
                />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open all modules menu"
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[10px] font-medium transition-colors min-h-[52px] cursor-pointer",
                  isAnyOverflowActive
                    ? "text-accent"
                    : "text-muted-subtle hover:text-foreground"
                )}
              >
                <MoreHorizontal className="h-[19px] w-[19px]" />
                <span>More</span>
              </button>
            </SheetTrigger>
            <SheetContent>
              <div className="mb-4">
                <SheetTitle>All Modules</SheetTitle>
                <SheetDescription>
                  Navigate across every pillar of LOCK IN.
                </SheetDescription>
              </div>
              <div className="grid grid-cols-1 gap-2 overflow-y-auto pr-1">
                {overflowIds.map(renderSheetLink)}
                <Separator className="my-2" />
                {SYSTEM_NAV_IDS.map(renderSheetLink)}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </>
  );
}
