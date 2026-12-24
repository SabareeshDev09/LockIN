import { cn } from "@/lib/utils";

interface BrandMarkProps {
  collapsed?: boolean;
  className?: string;
}

export function BrandMark({ collapsed = false, className }: BrandMarkProps) {
  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-card-elevated shadow-sm shadow-black/30">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M7 5V18H16"
            stroke="#F2F5F3"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="17" cy="6.5" r="2.2" fill="#A3FF65" />
        </svg>
      </div>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-bold tracking-[0.14em] text-foreground">
            LOCK IN
          </span>
          <span className="mt-1 text-[10px] font-medium tracking-[0.06em] text-muted-subtle uppercase">
            Personal Life OS
          </span>
        </div>
      )}
    </div>
  );
}
