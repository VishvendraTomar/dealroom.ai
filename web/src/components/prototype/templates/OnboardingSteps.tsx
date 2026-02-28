"use client";

import { Heart, Target, Bell, ChevronRight } from "lucide-react";

interface OnboardingStepsProps {
  title?: string;
  primaryColor?: string;
}

const STEPS = [
  {
    icon: Heart,
    title: "Your Wellness Goals",
    description: "Tell us what matters most to you — fitness, nutrition, mental health, or all of the above.",
  },
  {
    icon: Target,
    title: "Personalize Experience",
    description: "We'll match you with the best providers and programs based on your preferences.",
  },
  {
    icon: Bell,
    title: "Stay on Track",
    description: "Get reminders, progress updates, and recommendations tailored just for you.",
  },
];

export function OnboardingSteps({
  title = "Get Started",
  primaryColor = "#3b82f6",
}: OnboardingStepsProps) {
  const activeStep = 0;

  return (
    <div className="flex h-full flex-col px-6 pt-8">
      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-6">
        {STEPS.map((_, i) => (
          <div
            key={i}
            className="h-1 flex-1 rounded-full transition-colors"
            style={{
              backgroundColor: i <= activeStep ? primaryColor : "#e5e7eb",
            }}
          />
        ))}
      </div>

      {/* Active step content */}
      <div className="flex flex-col items-center text-center flex-1">
        <div
          className="flex size-16 items-center justify-center rounded-2xl mb-6"
          style={{ backgroundColor: `${primaryColor}15` }}
        >
          {(() => {
            const Icon = STEPS[activeStep].icon;
            return <Icon className="size-8" style={{ color: primaryColor }} />;
          })()}
        </div>

        <h1 className="text-xl font-bold text-gray-900">
          {STEPS[activeStep].title}
        </h1>
        <p className="mt-2 text-sm text-gray-500 leading-relaxed max-w-[260px]">
          {STEPS[activeStep].description}
        </p>

        {/* Preview dots */}
        <div className="flex gap-2 mt-8">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className="size-2 rounded-full transition-colors"
              style={{
                backgroundColor: i === activeStep ? primaryColor : "#d1d5db",
              }}
            />
          ))}
        </div>
      </div>

      {/* Bottom buttons */}
      <div className="flex gap-3 mb-8">
        <button className="flex-1 rounded-xl border border-gray-200 py-3.5 text-sm font-medium text-gray-600">
          Skip
        </button>
        <button
          className="flex flex-1 items-center justify-center gap-1 rounded-xl py-3.5 text-sm font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          Next
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
