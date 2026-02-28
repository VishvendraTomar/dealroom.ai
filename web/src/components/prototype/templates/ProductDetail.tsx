"use client";

import { Star, Heart, ShoppingCart, Minus, Plus, ChevronRight, Truck } from "lucide-react";

interface ProductDetailProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

export function ProductDetail({
  title = "Premium Yoga Mat",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: ProductDetailProps) {
  const desktop = variant === "desktop";

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      {/* Product image area */}
      <div className={`relative shrink-0 bg-gray-50 ${desktop ? "h-52" : "h-40"}`}>
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="size-24 rounded-2xl flex items-center justify-center"
            style={{ backgroundColor: `${primaryColor}15` }}
          >
            <ShoppingCart className="size-10" style={{ color: primaryColor }} />
          </div>
        </div>
        {/* Image dots */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`rounded-full ${i === 0 ? "w-4 h-1.5" : "size-1.5"}`}
              style={{ backgroundColor: i === 0 ? primaryColor : "#d1d5db" }}
            />
          ))}
        </div>
        {/* Wishlist */}
        <button className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full bg-white shadow-sm">
          <Heart className="size-4 text-gray-400" />
        </button>
      </div>

      <div className={`flex-1 ${desktop ? "px-8 pt-5 pb-4" : "px-5 pt-4 pb-3"}`}>
        {/* Rating */}
        <div className="flex items-center gap-2 mb-1">
          <div className="flex">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                className={`size-3.5 ${i <= 4 ? "fill-amber-500 text-amber-500" : "text-gray-200"}`}
              />
            ))}
          </div>
          <span className="text-xs text-gray-500">4.8 (256 reviews)</span>
        </div>

        {/* Title + price */}
        <h1 className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</h1>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xl font-bold" style={{ color: primaryColor }}>$49.99</span>
          <span className="text-sm text-gray-400 line-through">$69.99</span>
          <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">-29%</span>
        </div>

        {/* Description */}
        <p className="mt-3 text-sm text-gray-600 leading-relaxed">
          Premium eco-friendly yoga mat with superior grip and cushioning. Made from natural rubber with alignment markers.
        </p>

        {/* Color options */}
        <div className="mt-4">
          <p className="text-xs font-medium text-gray-500 mb-2">Color</p>
          <div className="flex gap-2">
            {["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"].map((color, i) => (
              <button
                key={color}
                className={`size-7 rounded-full ${i === 0 ? "ring-2 ring-offset-1" : ""}`}
                style={{ backgroundColor: color, ...(i === 0 ? { outlineColor: color } : {}) }}
              />
            ))}
          </div>
        </div>

        {/* Quantity */}
        <div className="mt-4 flex items-center gap-3">
          <p className="text-xs font-medium text-gray-500">Qty</p>
          <div className="flex items-center border border-gray-200 rounded-lg">
            <button className="px-2.5 py-1.5">
              <Minus className="size-3.5 text-gray-500" />
            </button>
            <span className="px-3 text-sm font-medium text-gray-900 border-x border-gray-200">1</span>
            <button className="px-2.5 py-1.5">
              <Plus className="size-3.5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Delivery info */}
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2.5">
          <Truck className="size-4 text-gray-400" />
          <span className="text-xs text-gray-600">Free delivery by <span className="font-medium">Feb 28</span></span>
          <ChevronRight className="size-3.5 text-gray-400 ml-auto" />
        </div>
      </div>

      {/* CTA */}
      <div className={`shrink-0 border-t border-gray-100 bg-white ${desktop ? "px-8 py-4" : "px-5 py-3"}`}>
        <button
          className="w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md flex items-center justify-center gap-2"
          style={{ backgroundColor: primaryColor }}
        >
          <ShoppingCart className="size-4" />
          Add to Cart — $49.99
        </button>
      </div>
    </div>
  );
}
