"use client";

import { Mail, Phone, ChevronRight, Fingerprint, Shield, Smartphone } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface LoginScreenProps {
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

function detectIndustry(industry?: string, projectName?: string): string {
  if (industry) {
    const lower = industry.toLowerCase();
    if (lower.includes("health") || lower.includes("hospital") || lower.includes("medical") || lower.includes("clinic")) return "healthcare";
    if (lower.includes("ecommerce") || lower.includes("shop") || lower.includes("retail") || lower.includes("marketplace")) return "ecommerce";
    if (lower.includes("fintech") || lower.includes("bank") || lower.includes("payment") || lower.includes("wallet")) return "fintech";
    if (lower.includes("education") || lower.includes("learn") || lower.includes("school") || lower.includes("edtech")) return "education";
    if (lower.includes("food") || lower.includes("restaurant")) return "food";
  }
  if (projectName) {
    const lower = projectName.toLowerCase();
    if (lower.includes("health") || lower.includes("care") || lower.includes("med") || lower.includes("doctor")) return "healthcare";
    if (lower.includes("shop") || lower.includes("store") || lower.includes("mart")) return "ecommerce";
    if (lower.includes("bank") || lower.includes("pay") || lower.includes("fin")) return "fintech";
    if (lower.includes("learn") || lower.includes("edu") || lower.includes("school")) return "education";
  }
  return "";
}

export function LoginScreen({
  title,
  primaryColor = "#3b82f6",
  variant = "mobile",
  projectName,
  industry,
  appName,
  customData,
  onNavigate,
}: LoginScreenProps) {
  const desktop = variant === "desktop";
  const detectedIndustry = detectIndustry(industry, projectName || title);
  const displayName = projectName || appName || title || "App";

  // Domain-specific login methods
  const renderAuthMethods = () => {
    switch (detectedIndustry) {
      case "healthcare":
        return (
          <>
            {/* Primary: Phone + OTP */}
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
                <Phone className="size-4 text-gray-400" />
                <span className="text-sm text-gray-400">Phone number</span>
              </div>
              <button
                className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold text-white cursor-pointer transition-transform active:scale-[0.98]"
                style={{ backgroundColor: primaryColor }}
                onClick={() => onNavigate?.("home_dashboard")}
              >
                Send OTP
                <ChevronRight className="size-4" />
              </button>
            </div>
            {/* Secondary: ABHA */}
            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-200" />
              <span className="text-xs text-gray-400">or</span>
              <div className="h-px flex-1 bg-gray-200" />
            </div>
            <button className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-medium text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => onNavigate?.("home_dashboard")}>
              <Shield className="size-4 text-emerald-600" />
              Login with ABHA ID
            </button>
            <button className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-medium text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => onNavigate?.("home_dashboard")}>
              <svg className="size-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </button>
          </>
        );

      case "fintech":
        return (
          <>
            {/* Primary: Phone + OTP */}
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
                <Phone className="size-4 text-gray-400" />
                <span className="text-sm text-gray-400">Registered mobile number</span>
              </div>
              <button
                className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold text-white cursor-pointer transition-transform active:scale-[0.98]"
                style={{ backgroundColor: primaryColor }}
                onClick={() => onNavigate?.("home_dashboard")}
              >
                Get OTP
                <ChevronRight className="size-4" />
              </button>
            </div>
            {/* Secondary: Biometric */}
            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-200" />
              <span className="text-xs text-gray-400">or</span>
              <div className="h-px flex-1 bg-gray-200" />
            </div>
            <button className="flex w-full items-center justify-center gap-2 rounded-xl border-2 py-3.5 text-sm font-semibold cursor-pointer hover:opacity-90 transition-opacity" style={{ borderColor: primaryColor, color: primaryColor }} onClick={() => onNavigate?.("home_dashboard")}>
              <Fingerprint className="size-5" />
              Login with Biometrics
            </button>
            <button className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-medium text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => onNavigate?.("home_dashboard")}>
              <Smartphone className="size-4 text-gray-500" />
              Use MPIN
            </button>
          </>
        );

      case "ecommerce":
      case "food":
      default:
        return (
          <>
            {/* Primary: Email/Phone */}
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
                {detectedIndustry === "ecommerce" || detectedIndustry === "food" ? (
                  <>
                    <Mail className="size-4 text-gray-400" />
                    <span className="text-sm text-gray-400">Email or phone number</span>
                  </>
                ) : (
                  <>
                    <Phone className="size-4 text-gray-400" />
                    <span className="text-sm text-gray-400">Phone or email</span>
                  </>
                )}
              </div>
              <button
                className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold text-white cursor-pointer transition-transform active:scale-[0.98]"
                style={{ backgroundColor: primaryColor }}
                onClick={() => onNavigate?.("home_dashboard")}
              >
                Continue
                <ChevronRight className="size-4" />
              </button>
            </div>
            {/* Social */}
            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-200" />
              <span className="text-xs text-gray-400">or continue with</span>
              <div className="h-px flex-1 bg-gray-200" />
            </div>
            <div className="flex gap-3">
              <button className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-medium text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => onNavigate?.("home_dashboard")}>
                <svg className="size-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Google
              </button>
              <button className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-medium text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => onNavigate?.("home_dashboard")}>
                <svg className="size-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                </svg>
                Apple
              </button>
            </div>
          </>
        );
    }
  };

  return (
    <div className={`flex h-full flex-col ${desktop ? "px-8 pt-10" : "px-6 pt-8"}`}>
      <h1 className="text-xl font-bold text-gray-900">
        {customData?.title || `Welcome to ${displayName}`}
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        {customData?.subtitle || "Sign in to continue"}
      </p>

      {/* Auth methods */}
      <div className="mt-8">
        {renderAuthMethods()}
      </div>

      <div className="mt-auto mb-8 text-center space-y-2">
        <p className="text-xs text-gray-400">
          Don&apos;t have an account?{" "}
          <span className="font-medium cursor-pointer hover:underline" style={{ color: primaryColor }} onClick={() => onNavigate?.("signup_form")}>Sign up</span>
        </p>
        <p className="text-xs text-gray-400">
          <span className="cursor-pointer hover:underline" style={{ color: primaryColor }} onClick={() => onNavigate?.("forgot_password_screen")}>Forgot password?</span>
        </p>
      </div>
    </div>
  );
}
