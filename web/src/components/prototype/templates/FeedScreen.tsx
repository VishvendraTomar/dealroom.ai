"use client";

import { Heart, MessageCircle, Share2, Bookmark, Plus } from "lucide-react";

interface FeedScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const STORIES = [
  { name: "You", initials: "+", isAdd: true },
  { name: "Neha", initials: "NK" },
  { name: "Amit", initials: "AS" },
  { name: "Priya", initials: "PM" },
  { name: "Rahul", initials: "RV" },
];

const POSTS = [
  {
    id: 1,
    avatar: "NK",
    name: "Neha Kapoor",
    time: "2h ago",
    text: "Just completed my first marathon! \u{1F3C3}\u200D\u2640\uFE0F 42.195 km in 4:32:15",
    likes: 42,
    comments: 8,
  },
  {
    id: 2,
    avatar: "AS",
    name: "Amit Shah",
    time: "5h ago",
    text: "Beautiful sunset at Marine Drive today",
    likes: 128,
    comments: 24,
  },
];

export function FeedScreen({
  title = "Feed",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: FeedScreenProps) {
  const desktop = variant === "desktop";

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}>
      {/* Header */}
      <p className={`font-bold text-gray-900 mb-4 ${desktop ? "text-xl" : "text-lg"}`}>{title}</p>

      {/* Stories row */}
      <div className="flex gap-3 mb-5 overflow-x-auto pb-1">
        {STORIES.map((story) => (
          <div key={story.name} className="flex flex-col items-center gap-1 shrink-0">
            <div
              className={`flex items-center justify-center rounded-full text-white text-xs font-bold ${
                story.isAdd ? "border-2 border-dashed border-gray-300 bg-gray-100 text-gray-500" : ""
              }`}
              style={{
                width: desktop ? 56 : 48,
                height: desktop ? 56 : 48,
                ...(story.isAdd
                  ? {}
                  : {
                      background: `linear-gradient(135deg, ${primaryColor}, #f59e0b)`,
                      padding: 2,
                    }),
              }}
            >
              {story.isAdd ? (
                <Plus className="size-5 text-gray-400" />
              ) : (
                <div className="flex items-center justify-center rounded-full bg-white text-gray-700 text-xs font-bold w-full h-full">
                  <span
                    className="flex items-center justify-center rounded-full text-white text-[10px] font-bold"
                    style={{
                      width: desktop ? 50 : 42,
                      height: desktop ? 50 : 42,
                      backgroundColor: primaryColor,
                    }}
                  >
                    {story.initials}
                  </span>
                </div>
              )}
            </div>
            <span className="text-[10px] text-gray-600">{story.name}</span>
          </div>
        ))}
      </div>

      {/* Posts */}
      <div className="space-y-4 flex-1">
        {POSTS.map((post) => (
          <div key={post.id} className="rounded-xl border border-gray-100 bg-white overflow-hidden">
            {/* Post header */}
            <div className="flex items-center gap-2.5 px-3.5 pt-3 pb-2">
              <div
                className="flex items-center justify-center rounded-full text-white text-xs font-bold shrink-0"
                style={{ width: 36, height: 36, backgroundColor: primaryColor }}
              >
                {post.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900">{post.name}</p>
                <p className="text-[10px] text-gray-400">{post.time}</p>
              </div>
            </div>

            {/* Post text */}
            <p className="text-sm text-gray-800 px-3.5 pb-2 leading-relaxed">{post.text}</p>

            {/* Image placeholder */}
            <div className="bg-gray-100 w-full" style={{ height: desktop ? 200 : 160 }}>
              <div className="flex items-center justify-center h-full text-gray-300 text-xs">
                Photo
              </div>
            </div>

            {/* Interaction bar */}
            <div className="flex items-center justify-between px-3.5 py-2.5">
              <div className="flex items-center gap-4">
                <button className="flex items-center gap-1 text-gray-500">
                  <Heart className="size-4" />
                  <span className="text-xs">{post.likes}</span>
                </button>
                <button className="flex items-center gap-1 text-gray-500">
                  <MessageCircle className="size-4" />
                  <span className="text-xs">{post.comments}</span>
                </button>
                <button className="text-gray-500">
                  <Share2 className="size-4" />
                </button>
              </div>
              <button className="text-gray-500">
                <Bookmark className="size-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* FAB */}
      <div className="relative">
        <button
          className="absolute bottom-4 right-0 flex items-center justify-center rounded-full text-white shadow-lg"
          style={{
            width: desktop ? 52 : 44,
            height: desktop ? 52 : 44,
            backgroundColor: primaryColor,
          }}
        >
          <Plus className="size-5" />
        </button>
      </div>
    </div>
  );
}
