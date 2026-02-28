"use client";

import {
  Eye,
  Lock,
  ChevronRight,
  Shield,
  Smartphone,
  CreditCard,
} from "lucide-react";

interface CardManagementScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const QUICK_ACTIONS = [
  { label: "Change PIN", icon: Lock },
  { label: "Transaction Alerts", icon: Smartphone },
  { label: "Block Card", icon: Shield, destructive: true },
];

export function CardManagementScreen({
  title = "Card Management",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: CardManagementScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Credit Card Visual */}
      <div
        className="mt-3 rounded-2xl p-5 text-white shadow-lg"
        style={{
          background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}cc)`,
        }}
      >
        <div className="flex items-center justify-between">
          <CreditCard className="size-6 opacity-80" />
          <span className="text-xs font-semibold tracking-wider opacity-80">
            VISA
          </span>
        </div>
        <div className="mt-6 flex items-center gap-1">
          <Eye className="size-3 opacity-60" />
          <p className="text-base font-medium tracking-[0.2em]">
            •••• •••• •••• 7834
          </p>
        </div>
        <div className="mt-4 flex items-end justify-between">
          <div>
            <p className="text-[9px] uppercase opacity-60">Card Holder</p>
            <p className="text-xs font-semibold tracking-wide">RAHUL MEHTA</p>
          </div>
          <div>
            <p className="text-[9px] uppercase opacity-60">Expires</p>
            <p className="text-xs font-semibold">12/28</p>
          </div>
        </div>
      </div>

      {/* Freeze Card Toggle */}
      <div className="mt-5 flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3">
        <div className="flex items-center gap-3">
          <Lock className="size-4 text-gray-500" />
          <div>
            <p className="text-sm font-medium text-gray-900">Freeze Card</p>
            <p className="text-[10px] text-gray-400">
              Temporarily disable all transactions
            </p>
          </div>
        </div>
        {/* Toggle switch visual */}
        <div className="h-6 w-11 rounded-full bg-gray-200 p-0.5">
          <div className="size-5 rounded-full bg-white shadow-sm" />
        </div>
      </div>

      {/* Daily Limit */}
      <div className="mt-4">
        <p className="text-sm font-semibold text-gray-900">Spending Limits</p>
        <div className="mt-2 rounded-xl border border-gray-200 px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Daily Limit</span>
            <span className="text-sm font-semibold text-gray-900">
              ₹50,000
            </span>
          </div>
          {/* Slider visual */}
          <div className="mt-2 h-1.5 w-full rounded-full bg-gray-100">
            <div
              className="h-1.5 rounded-full"
              style={{
                backgroundColor: primaryColor,
                width: "50%",
              }}
            />
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-[9px] text-gray-300">₹0</span>
            <span className="text-[9px] text-gray-300">₹1,00,000</span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-4 space-y-1">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.label}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 hover:bg-gray-50"
          >
            <action.icon
              className={`size-4 ${action.destructive ? "text-red-500" : "text-gray-500"}`}
            />
            <span
              className={`flex-1 text-left text-sm font-medium ${
                action.destructive ? "text-red-500" : "text-gray-900"
              }`}
            >
              {action.label}
            </span>
            <ChevronRight className="size-4 text-gray-300" />
          </button>
        ))}
      </div>
    </div>
  );
}
