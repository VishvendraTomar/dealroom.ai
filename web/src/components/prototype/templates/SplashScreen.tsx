"use client";

import { Sparkles } from "lucide-react";

interface SplashScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

export function SplashScreen({
  title = "WellnessHub",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: SplashScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div className={`flex h-full flex-col items-center justify-center text-center ${desktop ? "px-12" : "px-8"}`}>
      {/* Logo */}
      <div
        className="mb-4 flex size-20 items-center justify-center rounded-2xl shadow-lg"
        style={{ backgroundColor: primaryColor }}
      >
        <Sparkles className="size-10 text-white" />
      </div>

      {/* App name */}
      <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
      <p className="mt-2 text-sm text-gray-500">
        Your health, your schedule, your way.
      </p>

      {/* CTA */}
      <button
        className="mt-10 w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Get Started
      </button>
      <button className="mt-3 text-sm font-medium text-gray-500">
        I already have an account
      </button>
    </div>
  );
}
