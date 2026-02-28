"use client";

import { Camera, User, Mail, Phone, MapPin, Calendar } from "lucide-react";

interface ProfileEditProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
  onNavigate?: (target: string) => void;
  [key: string]: unknown;
}

const FIELDS = [
  { icon: User, label: "Full Name", value: "Sarah Johnson" },
  { icon: Mail, label: "Email", value: "sarah.j@email.com" },
  { icon: Phone, label: "Phone", value: "+1 (555) 123-4567" },
  { icon: MapPin, label: "Location", value: "San Francisco, CA" },
  { icon: Calendar, label: "Date of Birth", value: "March 15, 1992" },
];

export function ProfileEdit({
  title = "Edit Profile",
  primaryColor = "#3b82f6",
  variant = "mobile",
  onNavigate,
}: ProfileEditProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-4"}`}>
      <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Avatar */}
      <div className="mt-5 flex justify-center">
        <div className="relative">
          <div className="size-20 rounded-2xl bg-gray-100 flex items-center justify-center">
            <User className="size-10 text-gray-300" />
          </div>
          <button
            className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full border-2 border-white text-white shadow-sm"
            style={{ backgroundColor: primaryColor }}
          >
            <Camera className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Form fields */}
      <div className={`mt-6 space-y-3 ${desktop ? "max-w-lg mx-auto w-full" : ""}`}>
        {FIELDS.map((field) => {
          const Icon = field.icon;
          return (
            <div key={field.label}>
              <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1 block">
                {field.label}
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
                <Icon className="size-4 text-gray-400" />
                <span className="text-sm text-gray-900">{field.value}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bio field */}
      <div className={`mt-3 ${desktop ? "max-w-lg mx-auto w-full" : ""}`}>
        <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wide mb-1 block">
          Bio
        </label>
        <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
          <p className="text-sm text-gray-900 leading-relaxed">
            Wellness enthusiast. Love yoga and meditation. Always looking for new ways to stay healthy and balanced.
          </p>
        </div>
      </div>

      {/* Save button */}
      <div className={`mt-auto pt-4 ${desktop ? "max-w-lg mx-auto w-full" : ""}`}>
        <button
          className="w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md cursor-pointer transition-transform active:scale-[0.98]"
          style={{ backgroundColor: primaryColor }}
          onClick={() => onNavigate?.("home_dashboard")}
        >
          Save Changes
        </button>
        <button className="mt-2 w-full py-2 text-sm font-medium text-gray-400 cursor-pointer hover:text-gray-600 transition-colors" onClick={() => onNavigate?.("__back__")}>
          Cancel
        </button>
      </div>
    </div>
  );
}
