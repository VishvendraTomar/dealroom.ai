"use client";

import { Star, Camera, Image, ShoppingBag } from "lucide-react";

interface ReviewScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const PREVIOUS_REVIEWS = [
  {
    name: "Amit S.",
    rating: 5,
    text: "Great comfort! Wore them for a full marathon and my feet felt amazing. Best running shoes I've owned.",
    date: "Feb 20, 2026",
  },
  {
    name: "Neha G.",
    rating: 4,
    text: "Good value for money. The design is stylish but wish the sole was a bit softer.",
    date: "Feb 15, 2026",
  },
];

export function ReviewScreen({
  title = "Write a Review",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: ReviewScreenProps) {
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

      {/* Product Reference */}
      <div className="mt-3 flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3">
        <div className="flex size-12 items-center justify-center rounded-lg bg-gray-200">
          <ShoppingBag className="size-5 text-gray-400" />
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900">
            Nike Air Max 270
          </p>
          <p className="text-[11px] text-gray-400">
            Purchased on Feb 10, 2026
          </p>
        </div>
      </div>

      {/* Star Rating Selector */}
      <div className="mt-5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          How was the product?
        </p>
        <div className="mt-2 flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <button key={star} className="p-0.5">
              <Star
                className={`size-7 ${
                  star <= 4
                    ? "fill-amber-400 text-amber-400"
                    : "text-gray-300"
                }`}
              />
            </button>
          ))}
          <span className="ml-2 text-sm font-medium text-gray-600">
            4 / 5
          </span>
        </div>
      </div>

      {/* Photo Upload */}
      <div className="mt-5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Add Photos
        </p>
        <div className="mt-2 flex gap-2.5">
          {/* Uploaded Thumbnails */}
          <div className="flex size-16 items-center justify-center rounded-lg bg-gray-100 border border-gray-200 relative">
            <Image className="size-6 text-gray-400" />
            <div
              className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full text-white text-[8px] font-bold"
              style={{ backgroundColor: primaryColor }}
            >
              1
            </div>
          </div>
          <div className="flex size-16 items-center justify-center rounded-lg bg-gray-100 border border-gray-200 relative">
            <Image className="size-6 text-gray-400" />
            <div
              className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full text-white text-[8px] font-bold"
              style={{ backgroundColor: primaryColor }}
            >
              2
            </div>
          </div>
          {/* Add More */}
          <button
            className="flex size-16 flex-col items-center justify-center rounded-lg border-2 border-dashed gap-1"
            style={{ borderColor: `${primaryColor}40` }}
          >
            <Camera className="size-4" style={{ color: primaryColor }} />
            <span
              className="text-[8px] font-medium"
              style={{ color: primaryColor }}
            >
              Add
            </span>
          </button>
        </div>
      </div>

      {/* Review Text */}
      <div className="mt-5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Your Review
        </p>
        <div className="mt-2 rounded-xl border border-gray-200 bg-white p-3">
          <p className="text-sm text-gray-400 min-h-[72px]">
            Share your experience with this product...
          </p>
        </div>
      </div>

      {/* Submit Button */}
      <button
        className="mt-4 w-full rounded-xl py-3.5 text-sm font-semibold text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        Submit Review
      </button>

      {/* Previous Reviews */}
      <div className="mt-6">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Recent Reviews
        </p>
        <div className="mt-2 space-y-3">
          {PREVIOUS_REVIEWS.map((review) => (
            <div
              key={review.name}
              className="rounded-xl border border-gray-100 bg-white p-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="flex size-7 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {review.name.charAt(0)}
                  </div>
                  <span className="text-xs font-semibold text-gray-900">
                    {review.name}
                  </span>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`size-3 ${
                        s <= review.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                {review.text}
              </p>
              <p className="mt-1.5 text-[10px] text-gray-400">
                {review.date}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
