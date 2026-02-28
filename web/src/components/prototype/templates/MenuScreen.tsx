"use client";

import { Star, Plus, CircleDot, ChevronRight } from "lucide-react";

interface MenuScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const CATEGORIES = ["Starters", "Mains", "Desserts", "Drinks"];

const MENU_ITEMS = [
  {
    name: "Paneer Butter Masala",
    price: 280,
    veg: true,
    description: "Rich creamy gravy with paneer cubes",
    badge: null,
    customize: true,
  },
  {
    name: "Chicken Biryani",
    price: 350,
    veg: false,
    description: "Hyderabadi style dum biryani",
    badge: "Bestseller",
    customize: false,
  },
  {
    name: "Dal Makhani",
    price: 220,
    veg: true,
    description: "Slow-cooked black lentils",
    badge: null,
    customize: false,
  },
  {
    name: "Gulab Jamun (2pc)",
    price: 120,
    veg: true,
    description: "Deep-fried milk dumplings",
    badge: null,
    customize: false,
  },
];

export function MenuScreen({
  title = "The Spice Garden",
  primaryColor = "#e23744",
  variant = "mobile",
}: MenuScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Restaurant header */}
      <div className="flex items-center justify-between">
        <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
        <span className="flex items-center gap-1 rounded-md bg-green-600 px-1.5 py-0.5 text-xs font-bold text-white">
          4.3 <Star className="size-2.5 fill-white text-white" />
        </span>
      </div>

      {/* Category tabs */}
      <div className="mt-3 flex gap-1 overflow-x-auto border-b border-gray-100 pb-0">
        {CATEGORIES.map((cat, i) => (
          <button
            key={cat}
            className={`shrink-0 px-3 py-2 text-xs font-medium ${
              i === 1
                ? "border-b-2 text-gray-900"
                : "text-gray-400"
            }`}
            style={i === 1 ? { borderColor: primaryColor, color: primaryColor } : undefined}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Menu items */}
      <div className="mt-3 space-y-3 flex-1">
        {MENU_ITEMS.map((item, i) => (
          <div key={i} className="flex gap-3 border-b border-gray-50 pb-3 last:border-0">
            {/* Left content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <CircleDot
                  className="size-3.5 shrink-0"
                  style={{ color: item.veg ? "#22c55e" : "#ef4444" }}
                />
                <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
              </div>
              <p className="mt-0.5 text-sm font-semibold text-gray-800">
                ₹{item.price}
              </p>
              {item.badge && (
                <span
                  className="mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {item.badge}
                </span>
              )}
              <p className="mt-1 text-[11px] text-gray-400 line-clamp-2">{item.description}</p>
              {item.customize && (
                <button className="mt-1 flex items-center gap-0.5 text-[10px] font-medium text-gray-500">
                  Customize <ChevronRight className="size-2.5" />
                </button>
              )}
            </div>
            {/* Image + Add button */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="size-20 shrink-0 rounded-lg bg-gray-100 flex items-center justify-center">
                <span className="text-2xl font-bold text-gray-200">
                  {item.name.charAt(0)}
                </span>
              </div>
              <button
                className="flex items-center gap-1 rounded-md border px-4 py-1 text-xs font-bold"
                style={{ borderColor: primaryColor, color: primaryColor }}
              >
                ADD
                <Plus className="size-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Cart bar */}
      <div
        className="mt-2 flex items-center justify-between rounded-xl px-4 py-3 text-white shadow-lg"
        style={{ backgroundColor: primaryColor }}
      >
        <div>
          <span className="text-sm font-bold">2 items</span>
          <span className="mx-2 text-white/60">|</span>
          <span className="text-sm font-bold">₹630</span>
        </div>
        <button className="flex items-center gap-1 text-sm font-semibold text-white">
          View Cart <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
