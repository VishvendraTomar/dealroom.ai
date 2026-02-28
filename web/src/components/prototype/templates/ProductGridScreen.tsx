"use client";

import { Search, Filter, Star, Heart, ShoppingBag } from "lucide-react";

interface ProductGridScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const CATEGORIES = [
  { label: "All", selected: true },
  { label: "Electronics", selected: false },
  { label: "Fashion", selected: false },
  { label: "Home", selected: false },
];

const PRODUCTS = [
  {
    name: "Nike Air Max 270",
    price: 8999,
    oldPrice: 12999,
    rating: 4.5,
    wishlisted: true,
  },
  {
    name: "iPhone 15 Case",
    price: 499,
    oldPrice: null,
    rating: 4.2,
    wishlisted: false,
  },
  {
    name: "Sony WH-1000XM5",
    price: 24990,
    oldPrice: null,
    rating: 4.8,
    wishlisted: false,
  },
  {
    name: "Levi's 511 Slim",
    price: 2499,
    oldPrice: 3999,
    rating: 4.1,
    wishlisted: false,
  },
  {
    name: "Samsung Galaxy Buds",
    price: 7499,
    oldPrice: 9999,
    rating: 4.3,
    wishlisted: true,
  },
  {
    name: "Adidas Ultraboost",
    price: 11999,
    oldPrice: null,
    rating: 4.6,
    wishlisted: false,
  },
];

export function ProductGridScreen({
  title = "Discover",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: ProductGridScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      <p
        className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}
      >
        {title}
      </p>

      {/* Search Bar */}
      <div className="mt-3 flex items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
          <Search className="size-4 text-gray-400" />
          <span className="text-sm text-gray-400">Search products...</span>
        </div>
        <button
          className="flex size-10 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${primaryColor}15` }}
        >
          <Filter className="size-4" style={{ color: primaryColor }} />
        </button>
      </div>

      {/* Category Pills */}
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.label}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium ${
              cat.selected
                ? "text-white"
                : "border border-gray-200 text-gray-600"
            }`}
            style={
              cat.selected
                ? { backgroundColor: primaryColor }
                : undefined
            }
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      <div
        className={`mt-4 grid gap-3 ${desktop ? "grid-cols-3" : "grid-cols-2"}`}
      >
        {PRODUCTS.map((product) => (
          <div
            key={product.name}
            className="rounded-xl border border-gray-100 bg-white shadow-sm overflow-hidden"
          >
            {/* Image Placeholder */}
            <div className="relative aspect-square bg-gray-100 flex items-center justify-center">
              <ShoppingBag className="size-8 text-gray-300" />
              <button className="absolute top-2 right-2">
                <Heart
                  className={`size-4 ${
                    product.wishlisted
                      ? "fill-red-500 text-red-500"
                      : "text-gray-400"
                  }`}
                />
              </button>
              {product.oldPrice && (
                <span
                  className="absolute top-2 left-2 rounded-md px-1.5 py-0.5 text-[9px] font-bold text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {Math.round(
                    ((product.oldPrice - product.price) / product.oldPrice) *
                      100
                  )}
                  % OFF
                </span>
              )}
            </div>
            {/* Details */}
            <div className="p-2.5">
              <p className="text-xs font-medium text-gray-900 truncate">
                {product.name}
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-sm font-bold text-gray-900">
                  ₹{product.price.toLocaleString("en-IN")}
                </span>
                {product.oldPrice && (
                  <span className="text-[10px] text-gray-400 line-through">
                    ₹{product.oldPrice.toLocaleString("en-IN")}
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-0.5">
                <Star className="size-3 fill-amber-400 text-amber-400" />
                <span className="text-[10px] font-medium text-gray-600">
                  {product.rating}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
