"use client";

import { Star, MapPin, Clock, Heart, Share2, ChevronRight, Video, Award } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface DetailProfileProps {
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
  [key: string]: unknown;
}

function detectIndustry(industry?: string, projectName?: string): string {
  const check = [industry, projectName].filter(Boolean).join(" ").toLowerCase();
  if (check.match(/health|hospital|medical|clinic|doctor|patient/)) return "healthcare";
  if (check.match(/ecommerce|shop|store|mart|retail/)) return "ecommerce";
  if (check.match(/food|restaurant/)) return "food";
  if (check.match(/real.?estate|property/)) return "realestate";
  if (check.match(/edu|learn|school|course/)) return "education";
  return "";
}

const INDUSTRY_DEFAULTS: Record<string, { title: string; role: string; tabs: string[]; rating: string; ratingCount: string; location: string; experience: string; services: any[]; cta: string }> = {
  healthcare: {
    title: "Dr. Anita Sharma",
    role: "Cardiologist",
    tabs: ["About", "Experience", "Reviews"],
    rating: "4.8",
    ratingCount: "234",
    location: "Koramangala",
    experience: "15 yrs exp",
    services: [
      { name: "General Consultation", price: "₹800", duration: "30 min" },
      { name: "ECG & Heart Check", price: "₹2,500", duration: "45 min" },
      { name: "Video Consultation", price: "₹600", duration: "20 min" },
    ],
    cta: "Book Appointment",
  },
  ecommerce: {
    title: "Nike Air Max 270",
    role: "Running Shoes",
    tabs: ["Details", "Reviews", "Similar"],
    rating: "4.7",
    ratingCount: "1.2K",
    location: "Free delivery",
    experience: "Best Seller",
    services: [
      { name: "Size 8 UK · Black/White", price: "₹8,999", duration: "In stock" },
      { name: "Size 9 UK · Red/Black", price: "₹8,999", duration: "In stock" },
      { name: "Size 10 UK · Blue/White", price: "₹9,499", duration: "2 left" },
    ],
    cta: "Add to Cart",
  },
  food: {
    title: "The Spice Garden",
    role: "North Indian · Pure Veg",
    tabs: ["Menu", "Reviews", "Photos"],
    rating: "4.3",
    ratingCount: "856",
    location: "Indiranagar",
    experience: "25 min delivery",
    services: [
      { name: "Paneer Butter Masala", price: "₹280", duration: "Bestseller" },
      { name: "Dal Makhani", price: "₹220", duration: "Chef's Special" },
      { name: "Butter Naan (2 pcs)", price: "₹60", duration: "" },
    ],
    cta: "Order Now",
  },
  realestate: {
    title: "3 BHK Whitefield",
    role: "Premium Apartment · Semi-furnished",
    tabs: ["Overview", "Amenities", "Location"],
    rating: "4.5",
    ratingCount: "42",
    location: "Whitefield, Bangalore",
    experience: "1,450 sq.ft",
    services: [
      { name: "2 Car Parking", price: "Included", duration: "" },
      { name: "Swimming Pool & Gym", price: "Included", duration: "" },
      { name: "Clubhouse Access", price: "₹5,000/yr", duration: "" },
    ],
    cta: "Schedule Visit",
  },
  education: {
    title: "CS101 - Data Structures",
    role: "Prof. Arun Kumar",
    tabs: ["Overview", "Curriculum", "Reviews"],
    rating: "4.8",
    ratingCount: "3.2K",
    location: "Online",
    experience: "32 lectures · 48 hrs",
    services: [
      { name: "Full Course Access", price: "₹4,999", duration: "Lifetime" },
      { name: "Certificate Included", price: "", duration: "On completion" },
      { name: "Practice Problems", price: "", duration: "200+ exercises" },
    ],
    cta: "Enroll Now",
  },
};

const FALLBACK = {
  title: "Sarah Mitchell",
  role: "Certified Wellness Therapist",
  tabs: ["About", "Services", "Reviews"],
  rating: "4.9",
  ratingCount: "128",
  location: "Downtown",
  experience: "8 yrs exp",
  services: [
    { name: "Deep Tissue Massage", price: "$85", duration: "60 min" },
    { name: "Aromatherapy Session", price: "$95", duration: "75 min" },
    { name: "Stress Relief Package", price: "$120", duration: "90 min" },
  ],
  cta: "Book Appointment",
};

export function DetailProfile({
  title,
  primaryColor = "#3b82f6",
  variant = "mobile",
  projectName,
  industry,
  customData,
  onNavigate,
}: DetailProfileProps) {
  const desktop = variant === "desktop";
  const detected = detectIndustry(industry, projectName);
  const defaults = INDUSTRY_DEFAULTS[detected] || FALLBACK;

  const displayTitle = customData?.name || title || defaults.title;
  const role = customData?.role || customData?.subtitle || defaults.role;
  const tabs = customData?.tabs || defaults.tabs;
  const rating = customData?.rating || defaults.rating;
  const ratingCount = customData?.ratingCount || defaults.ratingCount;
  const location = customData?.location || defaults.location;
  const experience = customData?.experience || defaults.experience;
  const services = customData?.services || defaults.services;
  const cta = customData?.ctaText || defaults.cta;
  const badges = customData?.badges;

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      {/* Cover gradient */}
      <div
        className={`relative shrink-0 ${desktop ? "h-36" : "h-28"}`}
        style={{ background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}cc)` }}
      >
        <div className="absolute top-3 right-3 flex gap-2">
          <button className="flex size-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
            <Heart className="size-4 text-white" />
          </button>
          <button className="flex size-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
            <Share2 className="size-4 text-white" />
          </button>
        </div>
      </div>

      {/* Avatar + info */}
      <div className={`relative ${desktop ? "px-8" : "px-5"}`}>
        <div className="relative -mt-10 mb-3">
          <div className="size-20 rounded-2xl border-4 border-white bg-gray-100 shadow-md flex items-center justify-center">
            <span className="text-2xl font-bold text-gray-400">{displayTitle.charAt(0)}</span>
          </div>
        </div>

        <h1 className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{displayTitle}</h1>
        <p className="text-sm text-gray-500 mt-0.5">{role}</p>

        {/* Badges */}
        {badges && (
          <div className="flex gap-1.5 mt-2">
            {badges.map((badge: string, i: number) => (
              <span key={i} className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}>
                <Award className="size-2.5" />{badge}
              </span>
            ))}
          </div>
        )}

        {/* Rating + location */}
        <div className="flex items-center gap-3 mt-2">
          <span className="flex items-center gap-1 text-sm font-medium text-amber-600">
            <Star className="size-3.5 fill-amber-500 text-amber-500" />
            {rating} <span className="text-gray-400 font-normal">({ratingCount})</span>
          </span>
          <span className="flex items-center gap-1 text-sm text-gray-500">
            <MapPin className="size-3.5" />
            {location}
          </span>
          <span className="flex items-center gap-1 text-sm text-gray-500">
            <Clock className="size-3.5" />
            {experience}
          </span>
        </div>

        {/* Video consult badge for healthcare */}
        {detected === "healthcare" && (
          <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5">
            <Video className="size-3.5 text-blue-600" />
            <span className="text-[11px] font-medium text-blue-600">Video consultation available</span>
          </div>
        )}

        {/* Tabs */}
        <div className="mt-4 flex border-b border-gray-200">
          {tabs.map((tab: string, i: number) => (
            <button
              key={tab}
              className={`flex-1 pb-2.5 text-sm font-medium ${i === 0 ? "border-b-2" : "text-gray-400"}`}
              style={i === 0 ? { borderColor: primaryColor, color: primaryColor } : undefined}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Services */}
        <div className="mt-4 space-y-2">
          {services.map((service: any) => (
            <div key={service.name} className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50 p-3 cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30" onClick={() => onNavigate?.("booking_flow")}>
              <div>
                <p className="text-sm font-medium text-gray-900">{service.name}</p>
                {service.duration && <p className="text-[11px] text-gray-500">{service.duration}</p>}
              </div>
              <div className="flex items-center gap-2">
                {service.price && (
                  <span className="text-sm font-semibold" style={{ color: primaryColor }}>{service.price}</span>
                )}
                <ChevronRight className="size-4 text-gray-400" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className={`mt-auto shrink-0 border-t border-gray-100 bg-white ${desktop ? "px-8 py-4" : "px-5 py-3"}`}>
        <button
          className="w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md cursor-pointer transition-transform active:scale-[0.98]"
          style={{ backgroundColor: primaryColor }}
          onClick={() => onNavigate?.("booking_flow")}
        >
          {cta}
        </button>
      </div>
    </div>
  );
}
