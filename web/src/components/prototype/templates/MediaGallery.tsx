"use client";

import { Plus, Heart, Image } from "lucide-react";

interface MediaGalleryProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const CATEGORIES = ["All", "Photos", "Videos", "Albums"];

const GALLERY_ITEMS = [
  { gradient: "from-blue-400 to-blue-600", likes: 42, tall: true },
  { gradient: "from-emerald-400 to-teal-600", likes: 28, tall: false },
  { gradient: "from-purple-400 to-indigo-600", likes: 65, tall: false },
  { gradient: "from-amber-400 to-orange-600", likes: 33, tall: true },
  { gradient: "from-pink-400 to-rose-600", likes: 51, tall: false },
  { gradient: "from-cyan-400 to-blue-600", likes: 19, tall: false },
  { gradient: "from-violet-400 to-purple-600", likes: 44, tall: true },
  { gradient: "from-lime-400 to-emerald-600", likes: 37, tall: false },
];

export function MediaGallery({
  title = "Gallery",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: MediaGalleryProps) {
  const desktop = variant === "desktop";
  const columns = desktop ? 3 : 2;

  // Split items into columns for masonry layout
  const columnItems: typeof GALLERY_ITEMS[] = Array.from({ length: columns }, () => []);
  GALLERY_ITEMS.forEach((item, i) => {
    columnItems[i % columns].push(item);
  });

  return (
    <div className={`flex h-full flex-col ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      <div className="flex items-center justify-between mb-4">
        <p className={`font-bold text-gray-900 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>
        <span className="text-xs text-gray-500">{GALLERY_ITEMS.length} items</span>
      </div>

      {/* Category tabs */}
      <div className="flex gap-1.5 mb-4 overflow-x-auto">
        {CATEGORIES.map((cat, i) => (
          <button
            key={cat}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${
              i === 0 ? "text-white" : "border border-gray-200 text-gray-600"
            }`}
            style={i === 0 ? { backgroundColor: primaryColor } : undefined}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Masonry grid */}
      <div className="flex-1 overflow-y-auto">
        <div className="flex gap-2">
          {columnItems.map((col, colIdx) => (
            <div key={colIdx} className="flex-1 space-y-2">
              {col.map((item, i) => (
                <div
                  key={i}
                  className={`relative rounded-xl bg-gradient-to-br ${item.gradient} overflow-hidden ${
                    item.tall ? "h-40" : "h-28"
                  }`}
                >
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Image className="size-8 text-white/30" />
                  </div>
                  {/* Like count overlay */}
                  <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-black/30 px-2 py-0.5 backdrop-blur-sm">
                    <Heart className="size-3 text-white" />
                    <span className="text-[10px] text-white font-medium">{item.likes}</span>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Upload FAB */}
      <div className="relative">
        <button
          className="absolute -top-14 right-0 flex size-12 items-center justify-center rounded-full text-white shadow-lg"
          style={{ backgroundColor: primaryColor }}
        >
          <Plus className="size-5" />
        </button>
      </div>
    </div>
  );
}
