"use client";

import { ArrowLeft, Mail, KeyRound } from "lucide-react";

interface ForgotPasswordScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
  onNavigate?: (target: string) => void;
  [key: string]: unknown;
}

export function ForgotPasswordScreen({
  title = "Reset Password",
  primaryColor = "#3b82f6",
  variant = "mobile",
  onNavigate,
}: ForgotPasswordScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-4"}`}>
      {/* Back button */}
      <button className="flex items-center gap-1 text-sm text-gray-500 mb-6 cursor-pointer hover:text-gray-700 transition-colors" onClick={() => onNavigate?.("login_screen")}>
        <ArrowLeft className="size-4" />
        Back to Login
      </button>

      {/* Icon */}
      <div className="flex justify-center mb-4">
        <div
          className="flex size-14 items-center justify-center rounded-2xl"
          style={{ backgroundColor: `${primaryColor}15` }}
        >
          <KeyRound className="size-7" style={{ color: primaryColor }} />
        </div>
      </div>

      <p className="text-lg font-bold text-gray-900 text-center">{title}</p>
      <p className="text-sm text-gray-500 text-center mt-1.5 leading-relaxed">
        Enter your email address and we&apos;ll send you a link to reset your password.
      </p>

      {/* Email input */}
      <div className="mt-6">
        <label className="text-sm font-medium text-gray-700 mb-1.5 block">Email Address</label>
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-3">
          <Mail className="size-4 text-gray-400" />
          <span className="text-sm text-gray-400">you@example.com</span>
        </div>
      </div>

      {/* Send button */}
      <button
        className="mt-6 w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md cursor-pointer transition-transform active:scale-[0.98]"
        style={{ backgroundColor: primaryColor }}
        onClick={() => onNavigate?.("login_screen")}
      >
        Send Reset Link
      </button>

      {/* Help text */}
      <div className="mt-4 rounded-lg border border-gray-100 bg-gray-50 p-3">
        <p className="text-xs text-gray-500 leading-relaxed">
          Check your spam folder if you don&apos;t see the email within a few minutes. The link expires in 24 hours.
        </p>
      </div>

      {/* Back to login */}
      <div className="mt-auto pt-6 text-center">
        <span className="text-sm text-gray-500">
          Remember your password?{" "}
          <span className="font-medium cursor-pointer hover:underline" style={{ color: primaryColor }} onClick={() => onNavigate?.("login_screen")}>Sign In</span>
        </span>
      </div>
    </div>
  );
}
