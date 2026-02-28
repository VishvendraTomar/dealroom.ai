"use client";

import { Search, Star, MapPin, Clock } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface SearchFilterListProps {
  title?: string;
  primaryColor?: string;
  items?: { name: string; category: string; rating: number; price: string; distance: string }[];
  variant?: "mobile" | "desktop";
  projectName?: string;
  clientName?: string;
  industry?: string;
  appName?: string;
  appType?: string;
  customData?: Record<string, any>;
  onNavigate?: (target: string) => void;
  [key: string]: unknown;
}

function detectIndustry(industry?: string, projectName?: string): string {
  const check = [industry, projectName].filter(Boolean).join(" ").toLowerCase();
  if (check.match(/health|hospital|medical|clinic|doctor|patient/)) return "healthcare";
  if (check.match(/ecommerce|shop|store|mart|retail|commerce/)) return "ecommerce";
  if (check.match(/food|restaurant|kitchen|eat/)) return "food";
  if (check.match(/real.?estate|property|hous/)) return "realestate";
  if (check.match(/travel|hotel|flight/)) return "travel";
  if (check.match(/edu|learn|school|course/)) return "education";
  return "";
}

// Domain-specific defaults
const INDUSTRY_DEFAULTS: Record<string, { title: string; placeholder: string; filters: string[]; items: any[] }> = {
  healthcare: {
    title: "Find a Doctor",
    placeholder: "Search by name, specialty...",
    filters: ["All", "Cardiologist", "Orthopedic", "Pediatric", "Dermatology"],
    items: [
      { name: "Dr. Anita Sharma", category: "Cardiologist · 15 yrs", rating: 4.8, price: "₹800", distance: "Today 2:30 PM" },
      { name: "Dr. Praveen Kumar", category: "Orthopedic · 12 yrs", rating: 4.6, price: "₹1,000", distance: "Tomorrow 9 AM" },
      { name: "Dr. Meena Sundaram", category: "Pediatrician · 20 yrs", rating: 4.9, price: "₹600", distance: "Today 4:00 PM" },
    ],
  },
  ecommerce: {
    title: "Shop",
    placeholder: "Search products...",
    filters: ["All", "Electronics", "Fashion", "Home", "Beauty"],
    items: [
      { name: "Nike Air Max 270", category: "Footwear", rating: 4.8, price: "₹8,999", distance: "Free delivery" },
      { name: "Sony WH-1000XM5", category: "Headphones", rating: 4.7, price: "₹24,990", distance: "2-day delivery" },
      { name: "Levi's 501 Original", category: "Jeans", rating: 4.5, price: "₹3,499", distance: "Free delivery" },
    ],
  },
  food: {
    title: "Restaurants",
    placeholder: "Search food or restaurants...",
    filters: ["All", "North Indian", "Pizza", "Chinese", "Desserts"],
    items: [
      { name: "The Spice Garden", category: "North Indian · ₹₹", rating: 4.3, price: "25 min", distance: "1.2 km" },
      { name: "Pizza House", category: "Italian · ₹₹₹", rating: 4.5, price: "20 min", distance: "0.8 km" },
      { name: "Wok Express", category: "Chinese · ₹₹", rating: 4.1, price: "30 min", distance: "2.0 km" },
    ],
  },
  realestate: {
    title: "Properties",
    placeholder: "Search by location...",
    filters: ["All", "Apartment", "Villa", "Plot", "Commercial"],
    items: [
      { name: "3 BHK, Whitefield", category: "1,450 sq.ft · Semi-furnished", rating: 4.5, price: "₹95L", distance: "Bangalore" },
      { name: "2 BHK, Koramangala", category: "1,100 sq.ft · Furnished", rating: 4.3, price: "₹78L", distance: "Bangalore" },
      { name: "4 BHK Villa, Sarjapur", category: "2,800 sq.ft · Premium", rating: 4.8, price: "₹2.4Cr", distance: "Bangalore" },
    ],
  },
  travel: {
    title: "Explore",
    placeholder: "Search destinations...",
    filters: ["All", "Hotels", "Flights", "Activities", "Packages"],
    items: [
      { name: "Taj Mahal Palace", category: "5-Star Hotel · Mumbai", rating: 4.9, price: "₹12,500/night", distance: "Beach view" },
      { name: "IndiGo 6E-234", category: "BLR → BOM · 1h 30m", rating: 4.2, price: "₹4,250", distance: "Direct" },
      { name: "Kerala Backwaters", category: "3N/4D Package", rating: 4.7, price: "₹18,500", distance: "Alleppey" },
    ],
  },
  education: {
    title: "Courses",
    placeholder: "Search courses...",
    filters: ["All", "Programming", "Design", "Business", "Data Science"],
    items: [
      { name: "CS101 - Data Structures", category: "Prof. Kumar · 32 lectures", rating: 4.8, price: "₹4,999", distance: "Beginner" },
      { name: "Advanced React", category: "Sarah Williams · 24 lectures", rating: 4.6, price: "₹3,499", distance: "Intermediate" },
      { name: "Machine Learning A-Z", category: "Dr. Patel · 48 lectures", rating: 4.9, price: "₹6,999", distance: "Advanced" },
    ],
  },
};

const FALLBACK_DEFAULTS = {
  title: "Discover",
  placeholder: "Search...",
  filters: ["All", "Popular", "Nearby", "New", "Top Rated"],
  items: [
    { name: "Sunrise Yoga Studio", category: "Yoga", rating: 4.9, price: "$30/session", distance: "0.8 mi" },
    { name: "Peak Performance Gym", category: "Fitness", rating: 4.7, price: "$45/month", distance: "1.2 mi" },
    { name: "Serenity Spa & Wellness", category: "Spa", rating: 4.8, price: "$85/visit", distance: "2.1 mi" },
    { name: "NutriLife Clinic", category: "Nutrition", rating: 4.6, price: "$120/consult", distance: "0.5 mi" },
  ],
};

export function SearchFilterList({
  title,
  primaryColor = "#3b82f6",
  items,
  variant = "mobile",
  projectName,
  industry,
  customData,
  onNavigate,
}: SearchFilterListProps) {
  const desktop = variant === "desktop";
  const detected = detectIndustry(industry, projectName || title);
  const defaults = INDUSTRY_DEFAULTS[detected] || FALLBACK_DEFAULTS;

  const displayTitle = customData?.title || title || defaults.title;
  const placeholder = customData?.searchPlaceholder || defaults.placeholder;
  const filters = customData?.filterChips || defaults.filters;
  const displayItems = customData?.items || items || defaults.items;
  const distanceLabel = detected === "healthcare" ? "Available" : detected === "food" ? "ETA" : "";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-3" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">{displayTitle}</p>

      {/* Search bar */}
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
        <Search className="size-4 text-gray-400" />
        <span className="text-sm text-gray-400">{placeholder}</span>
      </div>

      {/* Filter chips */}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {filters.map((f: string, i: number) => (
          <button
            key={f}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
              i === 0 ? "text-white" : "border border-gray-200 bg-white text-gray-600"
            }`}
            style={i === 0 ? { backgroundColor: primaryColor } : undefined}
          >
            {f}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="mt-3 space-y-2">
        {displayItems.map((item: any, i: number) => (
          <div key={i} className="flex gap-3 rounded-xl border border-gray-100 bg-white p-3 cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30" onClick={() => onNavigate?.("detail_profile")}>
            {/* Thumbnail */}
            <div className="size-14 shrink-0 rounded-lg bg-gray-100 flex items-center justify-center">
              <span className="text-lg font-bold text-gray-300">{item.name?.charAt(0) || item.avatar || "?"}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
              <p className="text-[11px] text-gray-500">{item.category || item.subtitle}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="flex items-center gap-0.5 text-[11px] font-medium text-amber-600">
                  <Star className="size-3 fill-amber-500 text-amber-500" />
                  {item.rating}
                </span>
                <span className="flex items-center gap-0.5 text-[11px] text-gray-400">
                  {detected === "healthcare" ? <Clock className="size-3" /> : <MapPin className="size-3" />}
                  {item.distance || item.available}
                </span>
                <span className="ml-auto text-xs font-semibold" style={{ color: primaryColor }}>
                  {item.price || item.fee}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
