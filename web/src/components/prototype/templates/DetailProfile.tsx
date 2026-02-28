"use client";

import { Star, MapPin, Clock, Heart, Share2, ChevronRight } from "lucide-react";

interface DetailProfileProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const TABS = ["About", "Services", "Reviews"];

const REVIEWS = [
  { name: "Emma W.", rating: 5, text: "Amazing experience! Very professional and attentive.", time: "2 days ago" },
  { name: "Michael R.", rating: 4, text: "Great service, would definitely recommend.", time: "1 week ago" },
];

export function DetailProfile({
  title = "Sarah Mitchell",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: DetailProfileProps) {
  const desktop = variant === "desktop";

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      {/* Cover gradient */}
      <div
        className={`relative shrink-0 ${desktop ? "h-36" : "h-28"}`}
        style={{
          background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}cc)`,
        }}
      >
        {/* Action buttons */}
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
            <span className="text-2xl font-bold text-gray-400">
              {title.charAt(0)}
            </span>
          </div>
        </div>

        <h1 className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</h1>
        <p className="text-sm text-gray-500 mt-0.5">Certified Wellness Therapist</p>

        {/* Rating + location */}
        <div className="flex items-center gap-3 mt-2">
          <span className="flex items-center gap-1 text-sm font-medium text-amber-600">
            <Star className="size-3.5 fill-amber-500 text-amber-500" />
            4.9 <span className="text-gray-400 font-normal">(128)</span>
          </span>
          <span className="flex items-center gap-1 text-sm text-gray-500">
            <MapPin className="size-3.5" />
            Downtown
          </span>
          <span className="flex items-center gap-1 text-sm text-gray-500">
            <Clock className="size-3.5" />
            8 yrs exp
          </span>
        </div>

        {/* Tabs */}
        <div className="mt-4 flex border-b border-gray-200">
          {TABS.map((tab, i) => (
            <button
              key={tab}
              className={`flex-1 pb-2.5 text-sm font-medium ${
                i === 0
                  ? "border-b-2"
                  : "text-gray-400"
              }`}
              style={i === 0 ? { borderColor: primaryColor, color: primaryColor } : undefined}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* About content */}
        <div className="mt-4">
          <p className="text-sm text-gray-600 leading-relaxed">
            Specializing in holistic wellness therapies with over 8 years of experience.
            Certified in deep tissue massage, aromatherapy, and stress management.
          </p>

          {/* Services quick view */}
          <div className="mt-4 space-y-2">
            {[
              { name: "Deep Tissue Massage", price: "$85", duration: "60 min" },
              { name: "Aromatherapy Session", price: "$95", duration: "75 min" },
              { name: "Stress Relief Package", price: "$120", duration: "90 min" },
            ].map((service) => (
              <div key={service.name} className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50 p-3">
                <div>
                  <p className="text-sm font-medium text-gray-900">{service.name}</p>
                  <p className="text-[11px] text-gray-500">{service.duration}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold" style={{ color: primaryColor }}>{service.price}</span>
                  <ChevronRight className="size-4 text-gray-400" />
                </div>
              </div>
            ))}
          </div>

          {/* Reviews preview */}
          {desktop && (
            <div className="mt-4">
              <p className="text-sm font-semibold text-gray-900 mb-2">Recent Reviews</p>
              {REVIEWS.map((review, i) => (
                <div key={i} className="mb-2 rounded-xl border border-gray-100 bg-gray-50 p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-gray-900">{review.name}</span>
                    <div className="flex">
                      {Array.from({ length: review.rating }).map((_, j) => (
                        <Star key={j} className="size-3 fill-amber-500 text-amber-500" />
                      ))}
                    </div>
                    <span className="text-[10px] text-gray-400 ml-auto">{review.time}</span>
                  </div>
                  <p className="text-xs text-gray-600">{review.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CTA */}
      <div className={`mt-auto shrink-0 border-t border-gray-100 bg-white ${desktop ? "px-8 py-4" : "px-5 py-3"}`}>
        <button
          className="w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
          style={{ backgroundColor: primaryColor }}
        >
          Book Appointment
        </button>
      </div>
    </div>
  );
}
