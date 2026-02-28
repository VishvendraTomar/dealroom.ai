"use client";

import { Heart, Shield, Zap } from "lucide-react";

interface OnboardingStepsProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
  onNavigate?: (target: string) => void;
  [key: string]: unknown;
}

const STEPS = [
  {
    icon: Heart,
    title: "Personalized for You",
    description: "Tell us your preferences and we'll tailor the experience just for you.",
  },
  {
    icon: Shield,
    title: "Your Data is Safe",
    description: "We use bank-level encryption to protect your personal information.",
  },
  {
    icon: Zap,
    title: "Get Started Instantly",
    description: "No lengthy setup — start using all features right away.",
  },
];

export function OnboardingSteps({
  title,
  primaryColor = "#3b82f6",
  variant = "mobile",
  onNavigate,
}: OnboardingStepsProps) {
  const desktop = variant === "desktop";
  const currentStep = 1; // Show second step active

  return (
    <div className={`flex h-full flex-col items-center ${desktop ? "px-10 pt-8 pb-4" : "px-6 pt-8 pb-4"}`}>
      {/* Step dots */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((_, i) => (
          <div
            key={i}
            className={`rounded-full transition-all ${
              i === currentStep ? "w-6 h-2" : "size-2"
            }`}
            style={{
              backgroundColor: i === currentStep ? primaryColor : i < currentStep ? primaryColor : "#d1d5db",
              opacity: i === currentStep ? 1 : i < currentStep ? 0.5 : 0.3,
            }}
          />
        ))}
      </div>

      {/* Icon */}
      <div
        className="flex size-20 items-center justify-center rounded-2xl mb-6"
        style={{ backgroundColor: `${primaryColor}15` }}
      >
        {(() => {
          const StepIcon = STEPS[currentStep].icon;
          return <StepIcon className="size-10" style={{ color: primaryColor }} />;
        })()}
      </div>

      {/* Content */}
      <h1 className={`font-bold text-center text-gray-900 ${desktop ? "text-2xl" : "text-xl"}`}>
        {title || STEPS[currentStep].title}
      </h1>
      <p className={`mt-3 text-center text-gray-500 leading-relaxed ${desktop ? "text-base max-w-lg" : "text-sm"}`}>
        {STEPS[currentStep].description}
      </p>

      {/* Feature highlights */}
      <div className={`mt-8 w-full space-y-3 ${desktop ? "max-w-md" : ""}`}>
        {["Smart recommendations", "Real-time notifications", "24/7 support"].map((item, i) => (
          <div key={i} className="flex items-center gap-3 rounded-xl bg-gray-50 px-4 py-3">
            <div
              className="flex size-6 items-center justify-center rounded-full text-white text-[10px] font-bold"
              style={{ backgroundColor: primaryColor }}
            >
              ✓
            </div>
            <span className="text-sm text-gray-700">{item}</span>
          </div>
        ))}
      </div>

      {/* Buttons */}
      <div className={`mt-auto w-full pt-4 ${desktop ? "max-w-md" : ""}`}>
        <button
          className="w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md cursor-pointer transition-transform active:scale-[0.98]"
          style={{ backgroundColor: primaryColor }}
          onClick={() => onNavigate?.("home_dashboard")}
        >
          Next
        </button>
        <button className="mt-2 w-full py-2 text-sm font-medium text-gray-400 cursor-pointer hover:text-gray-600 transition-colors" onClick={() => onNavigate?.("home_dashboard")}>
          Skip
        </button>
      </div>
    </div>
  );
}
