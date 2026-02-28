"use client";

import { Mail, User, Phone, Lock, Eye, Check } from "lucide-react";

interface SignUpFormProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
  onNavigate?: (target: string) => void;
  [key: string]: unknown;
}

export function SignUpForm({
  title = "Create Account",
  primaryColor = "#3b82f6",
  variant = "mobile",
  onNavigate,
}: SignUpFormProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-6 pt-6 pb-4"}`}>
      <h1 className={`font-bold text-gray-900 ${desktop ? "text-2xl" : "text-xl"}`}>{title}</h1>
      <p className="mt-1 text-sm text-gray-500">
        Join thousands of happy users
      </p>

      {/* Form fields */}
      <div className={`mt-6 space-y-3 ${desktop ? "max-w-md" : ""}`}>
        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
          <User className="size-4 text-gray-400" />
          <span className="text-sm text-gray-400">Full name</span>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
          <Mail className="size-4 text-gray-400" />
          <span className="text-sm text-gray-400">Email address</span>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
          <Phone className="size-4 text-gray-400" />
          <span className="text-sm text-gray-400">Phone number</span>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
          <Lock className="size-4 text-gray-400" />
          <span className="flex-1 text-sm text-gray-400">Password</span>
          <Eye className="size-4 text-gray-400" />
        </div>

        {/* Password strength */}
        <div className="flex gap-1.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full ${i <= 3 ? "" : "bg-gray-200"}`}
              style={i <= 3 ? { backgroundColor: primaryColor, opacity: i <= 2 ? 1 : 0.4 } : undefined}
            />
          ))}
        </div>
        <p className="text-[11px] text-gray-400">Medium strength</p>
      </div>

      {/* Terms */}
      <div className="mt-4 flex items-start gap-2.5">
        <div
          className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border-2"
          style={{ borderColor: primaryColor, backgroundColor: primaryColor }}
        >
          <Check className="size-2.5 text-white" />
        </div>
        <span className="text-xs text-gray-500 leading-relaxed">
          I agree to the <span className="font-medium" style={{ color: primaryColor }}>Terms of Service</span> and{" "}
          <span className="font-medium" style={{ color: primaryColor }}>Privacy Policy</span>
        </span>
      </div>

      {/* CTA */}
      <button
        className={`mt-6 w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md cursor-pointer transition-transform active:scale-[0.98] ${desktop ? "max-w-md" : ""}`}
        style={{ backgroundColor: primaryColor }}
        onClick={() => onNavigate?.("home_dashboard")}
      >
        Create Account
      </button>

      {/* Social signup */}
      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-gray-200" />
        <span className="text-xs text-gray-400">or sign up with</span>
        <div className="h-px flex-1 bg-gray-200" />
      </div>

      <div className={`flex gap-3 ${desktop ? "max-w-md" : ""}`}>
        {["Google", "Apple"].map((provider) => (
          <button
            key={provider}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-medium text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors"
            onClick={() => onNavigate?.("home_dashboard")}
          >
            {provider}
          </button>
        ))}
      </div>

      <p className="mt-auto pt-4 text-center text-xs text-gray-400">
        Already have an account?{" "}
        <span className="font-medium cursor-pointer hover:underline" style={{ color: primaryColor }} onClick={() => onNavigate?.("login_screen")}>Sign in</span>
      </p>
    </div>
  );
}
