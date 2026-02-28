"use client";

import { TrendingUp, ArrowUpRight } from "lucide-react";

interface AnalyticsChartProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const KPI_DATA = [
  { label: "Total Revenue", value: "$128.4K", change: "+18.2%", up: true },
  { label: "Active Users", value: "12,847", change: "+5.6%", up: true },
  { label: "Avg Session", value: "4m 32s", change: "-2.1%", up: false },
];

const CHART_POINTS = [30, 45, 38, 52, 48, 65, 58, 72, 68, 85, 78, 92];
const BAR_VALUES = [65, 42, 78, 55, 88, 45, 72];
const BAR_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function AnalyticsChart({
  title = "Analytics",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: AnalyticsChartProps) {
  const desktop = variant === "desktop";
  const maxChart = Math.max(...CHART_POINTS);
  const maxBar = Math.max(...BAR_VALUES);

  // Build SVG path for line chart
  const width = desktop ? 700 : 280;
  const height = 100;
  const points = CHART_POINTS.map((v, i) => ({
    x: (i / (CHART_POINTS.length - 1)) * width,
    y: height - (v / maxChart) * height,
  }));
  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <div className="flex items-center justify-between mb-4">
        <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
        <TrendingUp className="size-5" style={{ color: primaryColor }} />
      </div>

      {/* Time range pills */}
      <div className="flex gap-1.5 mb-4">
        {["7D", "30D", "90D", "1Y"].map((range, i) => (
          <button
            key={range}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${
              i === 1 ? "text-white" : "border border-gray-200 text-gray-600"
            }`}
            style={i === 1 ? { backgroundColor: primaryColor } : undefined}
          >
            {range}
          </button>
        ))}
      </div>

      {/* KPI cards */}
      <div className={`grid gap-2 mb-4 ${desktop ? "grid-cols-3" : "grid-cols-3"}`}>
        {KPI_DATA.map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-gray-100 bg-gray-50 p-3">
            <p className="text-[10px] text-gray-500 mb-1">{kpi.label}</p>
            <p className="text-sm font-bold text-gray-900">{kpi.value}</p>
            <div className={`flex items-center gap-0.5 mt-1 text-[10px] font-medium ${
              kpi.up ? "text-emerald-600" : "text-red-500"
            }`}>
              <ArrowUpRight className={`size-3 ${!kpi.up ? "rotate-90" : ""}`} />
              {kpi.change}
            </div>
          </div>
        ))}
      </div>

      {/* Line chart */}
      <div className="rounded-xl border border-gray-100 bg-white p-3 mb-4">
        <p className="text-xs font-semibold text-gray-900 mb-2">Revenue Trend</p>
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-20" preserveAspectRatio="none">
          <defs>
            <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={primaryColor} stopOpacity="0.2" />
              <stop offset="100%" stopColor={primaryColor} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill="url(#chartGrad)" />
          <path d={linePath} fill="none" stroke={primaryColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Current point */}
          <circle
            cx={points[points.length - 1].x}
            cy={points[points.length - 1].y}
            r="4"
            fill="white"
            stroke={primaryColor}
            strokeWidth="2"
          />
        </svg>
      </div>

      {/* Bar chart */}
      <div className="rounded-xl border border-gray-100 bg-white p-3">
        <p className="text-xs font-semibold text-gray-900 mb-2">Daily Activity</p>
        <div className="flex items-end gap-1.5 h-16">
          {BAR_VALUES.map((val, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div
                className="w-full rounded-t-md"
                style={{
                  height: `${(val / maxBar) * 100}%`,
                  backgroundColor: i === 4 ? primaryColor : `${primaryColor}30`,
                }}
              />
              <span className="text-[8px] text-gray-400">{BAR_LABELS[i]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
