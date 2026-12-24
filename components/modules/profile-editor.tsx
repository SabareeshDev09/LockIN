"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, RotateCcw, Shield, Save, AlertCircle } from "lucide-react";
import { useProfile } from "@/hooks/use-profile";
import { calculateBmi, formatTimestamp } from "@/lib/utils";
import type { UserProfile } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";

type ProfileFormState = Omit<UserProfile, "updatedAt">;

export function ProfileEditor() {
  const {
    profile,
    source,
    isLoading,
    isSaving,
    error,
    updateProfile,
    resetProfile,
  } = useProfile();

  const [form, setForm] = useState<ProfileFormState>({
    name: profile.name,
    age: profile.age,
    college: profile.college,
    degree: profile.degree,
    currentYear: profile.currentYear,
    currentSemester: profile.currentSemester,
    heightCm: profile.heightCm,
    currentWeightKg: profile.currentWeightKg,
    fitnessGoal: profile.fitnessGoal,
    exercisePreference: profile.exercisePreference,
    mainChallenge: profile.mainChallenge,
    sleepPreference: profile.sleepPreference,
    overallGoal: profile.overallGoal,
    onboardingCompleted: profile.onboardingCompleted,
  });

  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setForm({
      name: profile.name,
      age: profile.age,
      college: profile.college,
      degree: profile.degree,
      currentYear: profile.currentYear,
      currentSemester: profile.currentSemester,
      heightCm: profile.heightCm,
      currentWeightKg: profile.currentWeightKg,
      fitnessGoal: profile.fitnessGoal,
      exercisePreference: profile.exercisePreference,
      mainChallenge: profile.mainChallenge,
      sleepPreference: profile.sleepPreference,
      overallGoal: profile.overallGoal,
      onboardingCompleted: profile.onboardingCompleted,
    });
  }, [profile]);

  const bmi = calculateBmi(form.currentWeightKg, form.heightCm);

  const handleField = <K extends keyof ProfileFormState>(
    key: K,
    value: ProfileFormState[K]
  ) => {
    setSavedNotice(false);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const ok = await updateProfile(form);
    if (ok) {
      setSavedNotice(true);
    }
  };

  const handleReset = async () => {
    setSavedNotice(false);
    await resetProfile();
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">
              <Shield className="h-3 w-3" />
              Single-Owner Profile
            </Badge>
            <Badge variant="subtle">
              {source === "firestore"
                ? "Synced with Firestore"
                : "Stored locally on this device"}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Onboarding Profile
          </h1>
          <p className="text-sm text-muted">
            Starting context only — every value is editable and private.
          </p>
        </div>

        <div className="text-xs text-muted-subtle">
          {profile.updatedAt
            ? `Last saved ${formatTimestamp(profile.updatedAt)}`
            : "Using initial onboarding defaults"}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-sm text-accent"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>
            Profile saved{" "}
            {source === "firestore" ? "to Cloud Firestore." : "locally on this device."}
          </span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Identity & Academics */}
        <Card>
          <CardHeader>
            <CardTitle>Identity & Academics</CardTitle>
            <CardDescription>
              Core personal and university information.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => handleField("name", e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="age">Age</Label>
                <Input
                  id="age"
                  type="number"
                  min={13}
                  max={100}
                  value={form.age}
                  onChange={(e) =>
                    handleField("age", Number(e.target.value) || 0)
                  }
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="college">College / Institution</Label>
              <Input
                id="college"
                value={form.college}
                onChange={(e) => handleField("college", e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="degree">Degree & Specialization</Label>
              <Input
                id="degree"
                value={form.degree}
                onChange={(e) => handleField("degree", e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="currentYear">Current Year</Label>
                <Input
                  id="currentYear"
                  value={form.currentYear}
                  onChange={(e) => handleField("currentYear", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="currentSemester">Current Semester</Label>
                <Input
                  id="currentSemester"
                  value={form.currentSemester}
                  onChange={(e) =>
                    handleField("currentSemester", e.target.value)
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Physical Baseline */}
        <Card>
          <CardHeader>
            <CardTitle>Physical & Recovery Baseline</CardTitle>
            <CardDescription>
              Starting measurements and realistic movement preferences.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="heightCm">Height (cm)</Label>
                <Input
                  id="heightCm"
                  type="number"
                  min={100}
                  max={250}
                  value={form.heightCm}
                  onChange={(e) =>
                    handleField("heightCm", Number(e.target.value) || 0)
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="currentWeightKg">Current Weight (kg)</Label>
                <Input
                  id="currentWeightKg"
                  type="number"
                  min={30}
                  max={300}
                  step="0.1"
                  value={form.currentWeightKg}
                  onChange={(e) =>
                    handleField("currentWeightKg", Number(e.target.value) || 0)
                  }
                />
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted">
              Derived baseline BMI:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {bmi ?? "—"}
              </span>{" "}
              <span className="text-muted-subtle">
                (calculated from your starting inputs; not a clinical measure)
              </span>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fitnessGoal">Fitness Goal</Label>
              <Input
                id="fitnessGoal"
                value={form.fitnessGoal}
                onChange={(e) => handleField("fitnessGoal", e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exercisePreference">Exercise Preference</Label>
              <Input
                id="exercisePreference"
                value={form.exercisePreference}
                onChange={(e) =>
                  handleField("exercisePreference", e.target.value)
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sleepPreference">Sleep Preference</Label>
              <Input
                id="sleepPreference"
                value={form.sleepPreference}
                onChange={(e) => handleField("sleepPreference", e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Mindset & Transformation Direction */}
      <Card>
        <CardHeader>
          <CardTitle>Discipline & Direction</CardTitle>
          <CardDescription>
            Guides how future focus, routine, and accountability modules adapt to you.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="mainChallenge">Main Challenge</Label>
            <Textarea
              id="mainChallenge"
              value={form.mainChallenge}
              onChange={(e) => handleField("mainChallenge", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="overallGoal">Overall Goal</Label>
            <Textarea
              id="overallGoal"
              value={form.overallGoal}
              onChange={(e) => handleField("overallGoal", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 sm:px-6">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleReset}
          disabled={isSaving}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Initial Defaults
        </Button>

        <Button type="submit" disabled={isSaving}>
          <Save className="h-4 w-4" />
          {isSaving ? "Saving..." : "Save Profile"}
        </Button>
      </div>
    </form>
  );
}
