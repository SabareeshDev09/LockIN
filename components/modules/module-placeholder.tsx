import Link from "next/link";
import { ArrowLeft, Inbox, Sparkles } from "lucide-react";
import type { ModuleConfig } from "@/types";
import { ModuleIcon } from "@/components/module-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ModulePlaceholderProps {
  module: ModuleConfig;
}

export function ModulePlaceholder({ module }: ModulePlaceholderProps) {
  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border-strong bg-card text-accent shadow-sm shadow-black/30">
            <ModuleIcon name={module.icon} className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="subtle">{module.milestoneTag}</Badge>
              <Badge variant="default">Placeholder shell</Badge>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {module.label}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted">
              {module.description}
            </p>
          </div>
        </div>

        <Button asChild variant="outline" size="sm" className="self-start shrink-0">
          <Link href="/">
            <ArrowLeft className="h-3.5 w-3.5" />
            Command Center
          </Link>
        </Button>
      </section>

      {/* Honest empty metric slots */}
      {module.metricsPreview.length > 0 && (
        <section
          aria-label="Module metrics preview"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {module.metricsPreview.map((metric) => (
            <Card key={metric.label} className="p-5">
              <p className="text-xs font-medium text-muted">{metric.label}</p>
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="text-2xl font-semibold tracking-tight text-muted-subtle tabular-nums">
                  —
                </span>
                <span className="text-xs text-muted-subtle">{metric.unit}</span>
              </div>
              <p className="mt-1.5 text-[11px] text-muted-subtle">{metric.hint}</p>
            </Card>
          ))}
        </section>
      )}

      {/* Primary Empty State */}
      <Card className="border-dashed border-border-strong bg-card/60">
        <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center sm:py-16">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-border-strong bg-card-elevated text-muted">
            <Inbox className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-foreground">
            {module.emptyStateTitle}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
            {module.emptyStateDescription}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Button asChild size="sm">
              <Link href="/profile">Review Baseline Profile</Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link href="/settings">View Storage Status</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Planned Scope */}
      {module.plannedFeatures.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Planned for {module.milestoneTag}
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {module.plannedFeatures.map((feature) => (
              <Card key={feature.title} className="bg-surface/70">
                <CardHeader className="p-5">
                  <CardTitle className="text-sm">{feature.title}</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    {feature.detail}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
