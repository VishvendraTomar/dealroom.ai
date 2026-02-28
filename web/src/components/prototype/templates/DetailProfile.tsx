"use client";

import { Star, MapPin, Clock, ChevronRight, Heart, Share2 } from "lucide-react";

interface DetailProfileProps {
  title?: string;
  primaryColor?: string;
}

export function DetailProfile({
  title = "Maya Rodriguez",
  primaryColor = "#3b82f6",
}: DetailProfileProps) {
  return (
    <div className="flex h-full flex-col overflow-y-auto">
      {/* Cover image placeholder */}
      <div className="relative h-36 bg-gradient-to-br from-gray-200 to-gray-300">
        <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${primaryColor}20, ${primaryColor}40)` }} />
        <div className="absolute top-3 right-3 flex gap-2">
          <button className="flex size-8 items-center justify-center rounded-full bg-white/90 shadow-sm">
            <Heart className="size-4 text-gray-600" />
          </button>
          <button className="flex size-8 items-center justify-center rounded-full bg-white/90 shadow-sm">
            <Share2 className="size-4 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Avatar */}
      <div className="relative px-5">
        <div className="-mt-10 flex size-20 items-center justify-center rounded-2xl border-4 border-white bg-gray-100 text-2xl font-bold text-gray-400 shadow-sm">
          {title.charAt(0)}
        </div>
      </div>

      {/* Info */}
      <div className="px-5 pt-3">
        <h1 className="text-lg font-bold text-gray-900">{title}</h1>
        <p className="text-sm text-gray-500">Certified Yoga Instructor & Wellness Coach</p>

        <div className="mt-2 flex items-center gap-3">
          <div className="flex items-center gap-1">
            <Star className="size-3.5 fill-amber-400 text-amber-400" />
            <span className="text-sm font-semibold text-gray-900">4.9</span>
            <span className="text-xs text-gray-500">(128)</span>
          </div>
          <div className="flex items-center gap-1 text-gray-500">
            <MapPin className="size-3.5" />
            <span className="text-xs">2.1 mi away</span>
          </div>
          <div className="flex items-center gap-1 text-gray-500">
            <Clock className="size-3.5" />
            <span className="text-xs">Available today</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-4 flex border-b border-gray-200 px-5">
        {["About", "Services", "Reviews"].map((tab, i) => (
          <button
            key={tab}
            className="flex-1 pb-2.5 text-center text-sm font-medium transition-colors"
            style={{
              color: i === 0 ? primaryColor : "#9ca3af",
              borderBottom: i === 0 ? `2px solid ${primaryColor}` : "2px solid transparent",
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="px-5 pt-4 flex-1">
        <p className="text-sm text-gray-600 leading-relaxed">
          Specializing in Hatha and Vinyasa yoga with 8+ years of experience.
          Passionate about helping clients achieve balance through mindful movement
          and breathwork techniques.
        </p>

        <div className="mt-4 space-y-2">
          <p className="text-sm font-semibold text-gray-900">Services</p>
          {[
            { name: "Private Yoga Session", price: "$75", duration: "60 min" },
            { name: "Wellness Assessment", price: "$120", duration: "90 min" },
            { name: "Group Class", price: "$25", duration: "45 min" },
          ].map((s, i) => (
            <div key={i} className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
              <div>
                <p className="text-sm font-medium text-gray-900">{s.name}</p>
                <p className="text-xs text-gray-500">{s.duration}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold" style={{ color: primaryColor }}>{s.price}</span>
                <ChevronRight className="size-4 text-gray-400" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Book button */}
      <div className="px-5 py-3">
        <button
          className="w-full rounded-xl py-3.5 text-sm font-semibold text-white"
          style={{ backgroundColor: primaryColor }}
        >
          Book Appointment
        </button>
      </div>
    </div>
  );
}
