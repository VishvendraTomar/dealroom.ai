"use client";

import { Sparkles, Heart, ShoppingBag, Landmark, GraduationCap, Utensils, Plane, Building2, Truck, Wifi } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface SplashScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
  projectName?: string;
  clientName?: string;
  industry?: string;
  appName?: string;
  appType?: string;
  customData?: Record<string, any>;
  onNavigate?: (target: string) => void;
}

// Industry-specific taglines
const INDUSTRY_TAGLINES: Record<string, string[]> = {
  healthcare: ["Your Health, Our Priority", "Care at your fingertips"],
  ecommerce: ["Shop Smarter, Live Better", "Everything you need, delivered"],
  fintech: ["Banking Made Simple", "Your money, your way"],
  banking: ["Banking Made Simple", "Secure. Simple. Smart."],
  education: ["Learn Without Limits", "Knowledge at your pace"],
  food: ["Delicious, Delivered", "Great food, one tap away"],
  travel: ["Explore the World", "Your next adventure starts here"],
  realestate: ["Find Your Dream Home", "Home is where the heart is"],
  real_estate: ["Find Your Dream Home", "Home is where the heart is"],
  logistics: ["Deliver with Confidence", "Track every mile"],
  hr: ["Work Simplified", "Your workplace, streamlined"],
  social: ["Connect & Share", "Stay in touch with your world"],
  iot: ["Smart Living", "Control everything from one place"],
  insurance: ["Protection Made Simple", "Coverage you can count on"],
};

// Industry-specific gradient backgrounds
const INDUSTRY_GRADIENTS: Record<string, string> = {
  healthcare: "linear-gradient(135deg, #0891b2, #06b6d4, #22d3ee)",
  ecommerce: "linear-gradient(135deg, #7c3aed, #a855f7, #c084fc)",
  fintech: "linear-gradient(135deg, #1e3a5f, #2563eb, #3b82f6)",
  banking: "linear-gradient(135deg, #1e3a5f, #2563eb, #3b82f6)",
  education: "linear-gradient(135deg, #4338ca, #6366f1, #818cf8)",
  food: "linear-gradient(135deg, #ea580c, #f97316, #fb923c)",
  travel: "linear-gradient(135deg, #0369a1, #0ea5e9, #38bdf8)",
  realestate: "linear-gradient(135deg, #065f46, #059669, #34d399)",
  real_estate: "linear-gradient(135deg, #065f46, #059669, #34d399)",
  logistics: "linear-gradient(135deg, #b45309, #d97706, #fbbf24)",
  hr: "linear-gradient(135deg, #4338ca, #6366f1, #818cf8)",
  social: "linear-gradient(135deg, #be185d, #ec4899, #f472b6)",
  iot: "linear-gradient(135deg, #0f766e, #14b8a6, #5eead4)",
  insurance: "linear-gradient(135deg, #1e40af, #3b82f6, #60a5fa)",
};

// Industry-specific icons
const INDUSTRY_ICONS: Record<string, typeof Sparkles> = {
  healthcare: Heart,
  ecommerce: ShoppingBag,
  fintech: Landmark,
  banking: Landmark,
  education: GraduationCap,
  food: Utensils,
  travel: Plane,
  realestate: Building2,
  real_estate: Building2,
  logistics: Truck,
  iot: Wifi,
};

function detectIndustry(industry?: string, projectName?: string): string {
  if (industry) {
    const lower = industry.toLowerCase();
    for (const key of Object.keys(INDUSTRY_TAGLINES)) {
      if (lower.includes(key)) return key;
    }
  }
  // Try to infer from project name
  if (projectName) {
    const lower = projectName.toLowerCase();
    if (lower.includes("health") || lower.includes("care") || lower.includes("med") || lower.includes("hospital") || lower.includes("clinic") || lower.includes("doctor") || lower.includes("patient")) return "healthcare";
    if (lower.includes("shop") || lower.includes("store") || lower.includes("mart") || lower.includes("commerce")) return "ecommerce";
    if (lower.includes("bank") || lower.includes("pay") || lower.includes("fin") || lower.includes("wallet")) return "fintech";
    if (lower.includes("learn") || lower.includes("edu") || lower.includes("school") || lower.includes("academy") || lower.includes("course")) return "education";
    if (lower.includes("food") || lower.includes("eat") || lower.includes("restaurant") || lower.includes("kitchen")) return "food";
    if (lower.includes("travel") || lower.includes("trip") || lower.includes("hotel") || lower.includes("flight")) return "travel";
    if (lower.includes("home") || lower.includes("property") || lower.includes("real")) return "realestate";
    if (lower.includes("deliver") || lower.includes("logist") || lower.includes("ship") || lower.includes("fleet")) return "logistics";
  }
  return "";
}

export function SplashScreen({
  title,
  primaryColor = "#3b82f6",
  variant = "mobile",
  projectName,
  clientName,
  industry,
  appName,
  customData,
  onNavigate,
}: SplashScreenProps) {
  const desktop = variant === "desktop";
  const detectedIndustry = detectIndustry(industry, projectName || title);

  // Resolve display name: customData > projectName > appName > title > fallback
  const displayName = customData?.appName || projectName || appName || title || clientName || "App";

  // Resolve tagline
  const tagline = customData?.tagline
    || (INDUSTRY_TAGLINES[detectedIndustry]?.[0])
    || "Your experience, reimagined";

  const subtitle = customData?.subtitle || "";

  // Resolve gradient background
  const gradient = INDUSTRY_GRADIENTS[detectedIndustry]
    || `linear-gradient(135deg, ${primaryColor}, ${primaryColor}cc, ${primaryColor}99)`;

  // Resolve icon
  const Icon = INDUSTRY_ICONS[detectedIndustry] || Sparkles;

  // First letter for logo
  const logoLetter = displayName.charAt(0).toUpperCase();

  return (
    <div
      className="flex h-full flex-col items-center justify-center text-center"
      style={{ background: gradient }}
    >
      <div className={`flex flex-col items-center ${desktop ? "px-12" : "px-8"}`}>
        {/* Logo */}
        <div className="mb-4 flex size-20 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm shadow-lg">
          <div className="flex size-14 items-center justify-center rounded-xl bg-white shadow-md">
            <span className="text-2xl font-bold" style={{ color: primaryColor }}>
              {logoLetter}
            </span>
          </div>
        </div>

        {/* App name */}
        <h1 className="text-2xl font-bold text-white drop-shadow-sm">{displayName}</h1>
        <p className="mt-2 text-sm text-white/80">{tagline}</p>
        {subtitle && (
          <p className="mt-1 text-xs text-white/60">{subtitle}</p>
        )}

        {/* Industry icon accent */}
        <div className="mt-6 flex items-center gap-1.5 text-white/40">
          <Icon className="size-4" />
          <span className="text-[10px] font-medium uppercase tracking-widest">
            {detectedIndustry || "powered by ai"}
          </span>
        </div>

        {/* CTA */}
        <button
          className="mt-8 w-full rounded-xl bg-white py-3.5 text-sm font-semibold shadow-md cursor-pointer transition-transform active:scale-[0.98]"
          style={{ color: primaryColor }}
          onClick={() => onNavigate?.("login_screen")}
        >
          Get Started
        </button>
        <button
          className="mt-3 text-sm font-medium text-white/70 cursor-pointer hover:text-white/90 transition-colors"
          onClick={() => onNavigate?.("login_screen")}
        >
          I already have an account
        </button>
      </div>

      {/* Loading indicator */}
      <div className="absolute bottom-8 flex items-center gap-1.5">
        <div className="size-1.5 rounded-full bg-white/40 animate-pulse" />
        <div className="size-1.5 rounded-full bg-white/40 animate-pulse" style={{ animationDelay: "0.2s" }} />
        <div className="size-1.5 rounded-full bg-white/40 animate-pulse" style={{ animationDelay: "0.4s" }} />
      </div>
    </div>
  );
}
