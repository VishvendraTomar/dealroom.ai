"use client";

import { Camera, User, Mail, Phone, MapPin, Bell, ChevronRight, LogOut } from "lucide-react";

interface ProfileEditProps {
  title?: string;
  primaryColor?: string;
}

export function ProfileEdit({
  title = "My Profile",
  primaryColor = "#3b82f6",
}: ProfileEditProps) {
  return (
    <div className="flex h-full flex-col overflow-y-auto px-5 pt-6 pb-4">
      <h1 className="text-lg font-bold text-gray-900">{title}</h1>

      {/* Avatar upload area */}
      <div className="mt-5 flex flex-col items-center">
        <div className="relative">
          <div className="flex size-20 items-center justify-center rounded-2xl bg-gray-100 text-2xl font-bold text-gray-400">
            S
          </div>
          <button
            className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full border-2 border-white text-white shadow-sm"
            style={{ backgroundColor: primaryColor }}
          >
            <Camera className="size-3.5" />
          </button>
        </div>
        <p className="mt-2 text-sm font-medium text-gray-900">Sarah Johnson</p>
        <p className="text-xs text-gray-500">Premium Member</p>
      </div>

      {/* Form fields */}
      <div className="mt-6 space-y-3">
        {[
          { icon: User, label: "Full Name", value: "Sarah Johnson" },
          { icon: Mail, label: "Email", value: "sarah@example.com" },
          { icon: Phone, label: "Phone", value: "+1 (555) 123-4567" },
          { icon: MapPin, label: "Location", value: "San Francisco, CA" },
        ].map((field) => (
          <div
            key={field.label}
            className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3"
          >
            <field.icon className="size-4 text-gray-400 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-gray-400 uppercase tracking-wide">{field.label}</p>
              <p className="text-sm text-gray-900 truncate">{field.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Settings */}
      <div className="mt-6">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">Settings</p>
        <div className="space-y-1">
          {[
            { icon: Bell, label: "Notifications", subtitle: "Push & email alerts" },
          ].map((item) => (
            <button
              key={item.label}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 hover:bg-gray-50"
            >
              <item.icon className="size-4 text-gray-400" />
              <div className="flex-1 text-left">
                <p className="text-sm font-medium text-gray-900">{item.label}</p>
                <p className="text-[11px] text-gray-500">{item.subtitle}</p>
              </div>
              <ChevronRight className="size-4 text-gray-400" />
            </button>
          ))}
        </div>
      </div>

      {/* Save + Logout */}
      <div className="mt-auto pt-4 space-y-2">
        <button
          className="w-full rounded-xl py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          Save Changes
        </button>
        <button className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 py-3 text-sm font-medium text-red-500">
          <LogOut className="size-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
