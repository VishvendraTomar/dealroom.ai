"use client";

import { User, Bell, Shield, Moon, Globe, HelpCircle, LogOut, ChevronRight } from "lucide-react";

interface SettingsScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const SECTIONS = [
  {
    title: "Account",
    items: [
      { icon: User, label: "Personal Information", type: "link" as const },
      { icon: Globe, label: "Language", type: "value" as const, value: "English" },
    ],
  },
  {
    title: "Notifications",
    items: [
      { icon: Bell, label: "Push Notifications", type: "toggle" as const, enabled: true },
      { icon: Bell, label: "Email Notifications", type: "toggle" as const, enabled: false },
    ],
  },
  {
    title: "Privacy",
    items: [
      { icon: Shield, label: "Two-Factor Auth", type: "toggle" as const, enabled: true },
      { icon: Shield, label: "Privacy Settings", type: "link" as const },
    ],
  },
  {
    title: "Preferences",
    items: [
      { icon: Moon, label: "Dark Mode", type: "toggle" as const, enabled: false },
      { icon: HelpCircle, label: "Help & Support", type: "link" as const },
    ],
  },
];

export function SettingsScreen({
  title = "Settings",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: SettingsScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-4"}`}>
      <p className={`font-bold text-gray-900 mb-4 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      <div className={`space-y-5 ${desktop ? "max-w-2xl" : ""}`}>
        {SECTIONS.map((section) => (
          <div key={section.title}>
            <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wide mb-2">
              {section.title}
            </p>
            <div className="rounded-xl border border-gray-100 overflow-hidden">
              {section.items.map((item, i) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className={`flex items-center gap-3 bg-white px-4 py-3 ${
                      i > 0 ? "border-t border-gray-50" : ""
                    }`}
                  >
                    <div
                      className="flex size-8 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${primaryColor}10` }}
                    >
                      <Icon className="size-4" style={{ color: primaryColor }} />
                    </div>
                    <span className="flex-1 text-sm text-gray-900">{item.label}</span>
                    {item.type === "toggle" && (
                      <div
                        className={`w-9 h-5 rounded-full relative transition-colors ${
                          item.enabled ? "" : "bg-gray-200"
                        }`}
                        style={item.enabled ? { backgroundColor: primaryColor } : undefined}
                      >
                        <div
                          className={`absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform ${
                            item.enabled ? "translate-x-4" : "translate-x-0.5"
                          }`}
                        />
                      </div>
                    )}
                    {item.type === "link" && (
                      <ChevronRight className="size-4 text-gray-400" />
                    )}
                    {item.type === "value" && (
                      <span className="text-sm text-gray-500">{item.value}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Logout */}
      <button className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-3 text-sm font-medium text-red-600">
        <LogOut className="size-4" />
        Sign Out
      </button>

      <p className="mt-4 text-center text-[10px] text-gray-400">Version 2.4.1</p>
    </div>
  );
}
