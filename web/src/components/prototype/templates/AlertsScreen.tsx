"use client";

import { AlertTriangle, AlertCircle, Info, Bell, Check, Flame, Droplets, Lock, Thermometer } from "lucide-react";

interface AlertsScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const FILTERS = [
  { label: "All", color: undefined, active: true },
  { label: "Critical", color: "#ef4444", active: false },
  { label: "Warning", color: "#f59e0b", active: false },
  { label: "Info", color: "#3b82f6", active: false },
];

const ALERTS = [
  {
    severity: "critical",
    borderColor: "#ef4444",
    bgColor: "#fef2f2",
    icon: Lock,
    iconColor: "#ef4444",
    title: "Front Door Opened",
    device: "Smart Lock",
    detail: null,
    time: "2 min ago",
    ack: true,
  },
  {
    severity: "critical",
    borderColor: "#ef4444",
    bgColor: "#fef2f2",
    icon: Flame,
    iconColor: "#ef4444",
    title: "Smoke Detected",
    device: "Kitchen Sensor",
    detail: null,
    time: "5 min ago",
    ack: true,
  },
  {
    severity: "warning",
    borderColor: "#f59e0b",
    bgColor: "#fffbeb",
    icon: Droplets,
    iconColor: "#f59e0b",
    title: "High Humidity",
    device: "Bathroom Sensor",
    detail: "72% humidity",
    time: "1 hr ago",
    ack: false,
  },
  {
    severity: "info",
    borderColor: "#3b82f6",
    bgColor: "#eff6ff",
    icon: Thermometer,
    iconColor: "#3b82f6",
    title: "Thermostat Adjusted",
    device: "Auto mode: 23\u00B0C \u2192 22\u00B0C",
    detail: null,
    time: "2 hr ago",
    ack: false,
  },
  {
    severity: "info",
    borderColor: "#3b82f6",
    bgColor: "#eff6ff",
    icon: Bell,
    iconColor: "#3b82f6",
    title: "Firmware Update",
    device: "Smart Lock v2.1 available",
    detail: null,
    time: "5 hr ago",
    ack: false,
  },
];

function SeverityIcon({ severity }: { severity: string }) {
  if (severity === "critical") return <AlertTriangle className="size-3" />;
  if (severity === "warning") return <AlertCircle className="size-3" />;
  return <Info className="size-3" />;
}

export function AlertsScreen({
  title = "Alerts",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: AlertsScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
        <button className="text-xs font-medium" style={{ color: primaryColor }}>
          Mark All Read
        </button>
      </div>

      {/* Filter chips */}
      <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.label}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium flex items-center gap-1 ${
              f.active ? "text-white" : "border border-gray-200 text-gray-600"
            }`}
            style={f.active ? { backgroundColor: primaryColor } : undefined}
          >
            {f.color && !f.active && (
              <span
                className="inline-block rounded-full"
                style={{ width: 6, height: 6, backgroundColor: f.color }}
              />
            )}
            {f.label}
          </button>
        ))}
      </div>

      {/* Alert cards */}
      <div className="space-y-2.5 flex-1">
        {ALERTS.map((alert, i) => {
          const Icon = alert.icon;
          return (
            <div
              key={i}
              className="rounded-xl overflow-hidden flex"
              style={{ backgroundColor: alert.bgColor }}
            >
              {/* Left severity border */}
              <div className="w-1 shrink-0" style={{ backgroundColor: alert.borderColor }} />

              {/* Content */}
              <div className="flex-1 px-3 py-2.5">
                <div className="flex items-start gap-2.5">
                  <div
                    className="flex items-center justify-center rounded-lg shrink-0 mt-0.5"
                    style={{
                      width: 30,
                      height: 30,
                      backgroundColor: `${alert.borderColor}20`,
                    }}
                  >
                    <Icon className="size-3.5" style={{ color: alert.iconColor }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <SeverityIcon severity={alert.severity} />
                      <p className="text-xs font-semibold text-gray-900 truncate">{alert.title}</p>
                    </div>
                    <p className="text-[11px] text-gray-600">{alert.device}</p>
                    {alert.detail && (
                      <p className="text-[10px] text-gray-500 mt-0.5">{alert.detail}</p>
                    )}
                    <p className="text-[10px] text-gray-400 mt-1">{alert.time}</p>
                  </div>
                  {alert.ack && (
                    <button
                      className="shrink-0 flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium text-white mt-0.5"
                      style={{ backgroundColor: alert.borderColor }}
                    >
                      <Check className="size-3" />
                      Ack
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
