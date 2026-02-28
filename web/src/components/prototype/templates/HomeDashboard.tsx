"use client";

import {
  Calendar, Clock, Star, ChevronRight, Heart, ShoppingBag, Package,
  Stethoscope, Pill, AlertCircle, Video, ClipboardList, Wallet, ArrowUpRight,
  ArrowDownRight, TrendingUp, BookOpen, GraduationCap, Utensils, MapPin,
  Truck, Users, FileText,
} from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface HomeDashboardProps {
  title?: string;
  primaryColor?: string;
  items?: { name: string; time: string; provider: string }[];
  variant?: "mobile" | "desktop";
  projectName?: string;
  clientName?: string;
  industry?: string;
  appName?: string;
  appType?: string;
  customData?: Record<string, any>;
  onNavigate?: (target: string) => void;
}

function detectIndustry(industry?: string, projectName?: string, appName?: string): string {
  const check = [industry, projectName, appName].filter(Boolean).join(" ").toLowerCase();
  if (check.match(/health|hospital|medical|clinic|doctor|patient|pharma|care/)) return "healthcare";
  if (check.match(/ecommerce|shop|store|mart|retail|commerce|marketplace/)) return "ecommerce";
  if (check.match(/fintech|bank|payment|wallet|upi|lend|neobank/)) return "fintech";
  if (check.match(/educat|learn|school|academy|course|edtech|tutor/)) return "education";
  if (check.match(/food|restaurant|kitchen|delivery|swiggy|zomato|eat/)) return "food";
  if (check.match(/travel|trip|hotel|flight|booking|tour/)) return "travel";
  if (check.match(/real.?estate|property|hous|apartment|flat/)) return "realestate";
  if (check.match(/logist|deliver|ship|fleet|warehouse|courier/)) return "logistics";
  if (check.match(/hr|recruit|hiring|talent|workforce|employ/)) return "hr";
  if (check.match(/insur|policy|claim|premium|coverage/)) return "insurance";
  return "";
}

function detectAppRole(appName?: string, appType?: string): string {
  if (appType === "admin") return "admin";
  if (appType === "web") return "provider";
  const lower = (appName || "").toLowerCase();
  if (lower.includes("doctor") || lower.includes("provider") || lower.includes("seller") || lower.includes("teacher") || lower.includes("driver") || lower.includes("partner")) return "provider";
  if (lower.includes("admin") || lower.includes("hms") || lower.includes("panel") || lower.includes("dashboard") || lower.includes("management")) return "admin";
  return "consumer";
}

// ─── Healthcare Patient Dashboard ────────────────────────
function HealthcarePatientDashboard({ primaryColor, customData, desktop, onNavigate }: { primaryColor: string; customData?: Record<string, any>; desktop: boolean; onNavigate?: (target: string) => void }) {
  const userName = customData?.userName || "Rajesh";
  const quickActions = customData?.quickActions || ["Book Appointment", "My Reports", "Buy Medicines", "SOS"];
  const upcoming = customData?.upcomingAppointment || {
    doctor: "Dr. Anita Sharma",
    specialty: "Cardiologist",
    time: "Tomorrow 10:30 AM",
    hospital: "Koramangala Branch",
  };
  const prescription = customData?.recentPrescription || {
    medicine: "Metformin 500mg",
    doctor: "Dr. Sharma",
    date: "Feb 20, 2026",
  };

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-3" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">Hello, {userName} <span className="text-base">👋</span></p>
      <p className="text-xs text-gray-500">How are you feeling today?</p>

      {/* Quick Actions */}
      <div className={`mt-4 grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-4"}`}>
        {quickActions.slice(0, 4).map((action: string, i: number) => {
          const icons = [Stethoscope, FileText, Pill, AlertCircle];
          const colors = [primaryColor, "#f59e0b", "#10b981", "#ef4444"];
          const targets = ["search_filter_list", "detail_profile", "search_filter_list", ""];
          const Icon = icons[i % icons.length];
          return (
            <button key={action} className="flex flex-col items-center gap-1.5 rounded-xl border border-gray-100 bg-gray-50 py-2.5 px-1 cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30 active:scale-[0.97]"
              onClick={() => targets[i] && onNavigate?.(targets[i])}>
              <div className="flex size-8 items-center justify-center rounded-lg" style={{ backgroundColor: `${colors[i]}15` }}>
                <Icon className="size-4" style={{ color: colors[i] }} />
              </div>
              <span className="text-[9px] font-medium text-gray-600 text-center leading-tight">{action}</span>
            </button>
          );
        })}
      </div>

      {/* Upcoming Appointment */}
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold text-gray-900">Upcoming</p>
          <button className="text-xs font-medium cursor-pointer hover:underline" style={{ color: primaryColor }} onClick={() => onNavigate?.("appointment_list_screen")}>See all</button>
        </div>
        <div className="rounded-xl border border-gray-100 bg-white p-3 cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30" onClick={() => onNavigate?.("booking_flow")}>
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg text-white text-xs font-bold" style={{ backgroundColor: primaryColor }}>
              {upcoming.doctor.split(" ").pop()?.charAt(0) || "D"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900">{upcoming.doctor}</p>
              <p className="text-[11px] text-gray-500">{upcoming.specialty}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="flex items-center gap-1 text-[10px] text-gray-500">
                  <Clock className="size-3" />{upcoming.time}
                </span>
                <span className="flex items-center gap-1 text-[10px] text-gray-500">
                  <MapPin className="size-3" />{upcoming.hospital}
                </span>
              </div>
            </div>
            <ChevronRight className="size-4 text-gray-400 shrink-0 mt-1" />
          </div>
        </div>
      </div>

      {/* Recent Prescription */}
      <div className="mt-4">
        <p className="text-sm font-semibold text-gray-900 mb-2">Recent Prescription</p>
        <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
          <div className="flex size-8 items-center justify-center rounded-lg bg-green-50">
            <Pill className="size-4 text-green-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900">{prescription.medicine}</p>
            <p className="text-[11px] text-gray-500">{prescription.doctor} · {prescription.date}</p>
          </div>
        </div>
      </div>

      {/* Health Tip */}
      <div className="mt-4 mb-2 rounded-xl p-3" style={{ backgroundColor: `${primaryColor}08` }}>
        <div className="flex items-start gap-2">
          <Heart className="size-4 shrink-0 mt-0.5" style={{ color: primaryColor }} />
          <div>
            <p className="text-[11px] font-semibold" style={{ color: primaryColor }}>Health Tip</p>
            <p className="text-[11px] text-gray-600 leading-relaxed">
              {customData?.healthTip || "Walk 30 minutes daily to manage blood sugar levels effectively."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Healthcare Doctor Dashboard ─────────────────────────
function HealthcareDoctorDashboard({ primaryColor, customData, desktop, onNavigate }: { primaryColor: string; customData?: Record<string, any>; desktop: boolean; onNavigate?: (target: string) => void }) {
  const userName = customData?.userName || "Dr. Sharma";
  const stats = customData?.stats || { appointments: 12, videoCalls: 3, pendingReports: 2 };
  const nextPatient = customData?.nextPatient || {
    name: "Rajesh Kumar",
    age: "45M",
    type: "Follow-up",
    condition: "Diabetes Type 2",
    time: "10:30 AM",
  };

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-3" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">Good Morning, {userName}</p>
      <p className="text-xs text-gray-500">You have {stats.appointments} appointments today</p>

      {/* Stats */}
      <div className={`mt-4 grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-3"}`}>
        {[
          { label: "Today", value: stats.appointments, icon: Calendar, color: primaryColor },
          { label: "Video", value: stats.videoCalls, icon: Video, color: "#8b5cf6" },
          { label: "Pending", value: stats.pendingReports, icon: ClipboardList, color: "#f59e0b" },
        ].map((s) => (
          <div key={s.label} className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 py-3">
            <s.icon className="size-4 mb-1" style={{ color: s.color }} />
            <span className="text-base font-bold text-gray-900">{s.value}</span>
            <span className="text-[10px] text-gray-500">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Next Patient */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">Next Patient</p>
        <div className="rounded-xl border-2 p-3" style={{ borderColor: `${primaryColor}30` }}>
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600">
              {nextPatient.name.charAt(0)}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">{nextPatient.name}, {nextPatient.age}</p>
              <p className="text-[11px] text-gray-500">{nextPatient.type} · {nextPatient.condition}</p>
              <p className="text-[11px] font-medium mt-0.5" style={{ color: primaryColor }}>{nextPatient.time}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button className="flex-1 rounded-lg py-2 text-xs font-medium text-white cursor-pointer transition-transform active:scale-[0.97]" style={{ backgroundColor: primaryColor }} onClick={() => onNavigate?.("video_call")}>
              Start Consultation
            </button>
            <button className="flex-1 rounded-lg border border-gray-200 py-2 text-xs font-medium text-gray-600 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => onNavigate?.("detail_profile")}>
              View History
            </button>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-4 mb-2 flex gap-2">
        {[
          { label: "View Schedule", target: "calendar_screen" },
          { label: "Write Rx", target: "form_wizard" },
          { label: "Lab Results", target: "report_screen" },
        ].map(({ label, target }) => (
          <button key={label} className="flex-1 rounded-lg py-2 text-xs font-medium text-white cursor-pointer transition-transform active:scale-[0.97]" style={{ backgroundColor: primaryColor }} onClick={() => onNavigate?.(target)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── E-Commerce Dashboard ────────────────────────────────
function EcommerceDashboard({ primaryColor, customData, desktop, onNavigate }: { primaryColor: string; customData?: Record<string, any>; desktop: boolean; onNavigate?: (target: string) => void }) {
  const userName = customData?.userName || "Priya";
  const orders = customData?.recentOrders || [
    { name: "Nike Air Max 270", status: "Arriving Tomorrow", price: "₹8,999", image: "N" },
    { name: "iPhone 15 Clear Case", status: "Delivered", price: "₹999", image: "i" },
  ];

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-3" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">Hi {userName} <span className="text-base">👋</span></p>
      <p className="text-xs text-gray-500">What are you looking for today?</p>

      {/* Search bar */}
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 cursor-pointer hover:ring-2 hover:ring-blue-400/30 transition-all" onClick={() => onNavigate?.("search_filter_list")}>
        <ShoppingBag className="size-4 text-gray-400" />
        <span className="text-sm text-gray-400">Search products...</span>
      </div>

      {/* Categories */}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {(customData?.categories || ["Electronics", "Fashion", "Home", "Beauty"]).map((cat: string, i: number) => (
          <button
            key={cat}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${i === 0 ? "text-white" : "border border-gray-200 bg-white text-gray-600"}`}
            style={i === 0 ? { backgroundColor: primaryColor } : undefined}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Deals banner */}
      <div className="mt-4 rounded-xl p-4" style={{ background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}cc)` }}>
        <p className="text-xs text-white/80 font-medium">Limited Time</p>
        <p className="text-sm font-bold text-white mt-0.5">{customData?.dealTitle || "Up to 60% off on Electronics"}</p>
        <button className="mt-2 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold cursor-pointer transition-transform active:scale-[0.97]" style={{ color: primaryColor }} onClick={() => onNavigate?.("search_filter_list")}>
          Shop Now
        </button>
      </div>

      {/* Recent Orders */}
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold text-gray-900">Recent Orders</p>
          <button className="text-xs font-medium cursor-pointer hover:underline" style={{ color: primaryColor }} onClick={() => onNavigate?.("order_history_screen")}>View all</button>
        </div>
        <div className="space-y-2">
          {orders.map((order: any, i: number) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30" onClick={() => onNavigate?.("order_tracking_screen")}>
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gray-100">
                <Package className="size-5 text-gray-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{order.name}</p>
                <p className="text-[11px] text-gray-500">{order.status}</p>
              </div>
              <span className="text-xs font-semibold" style={{ color: primaryColor }}>{order.price}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Fintech Dashboard ───────────────────────────────────
function FintechDashboard({ primaryColor, customData, desktop, onNavigate }: { primaryColor: string; customData?: Record<string, any>; desktop: boolean; onNavigate?: (target: string) => void }) {
  const userName = customData?.userName || "Rahul";
  const balance = customData?.balance || "₹1,25,340.50";
  const transactions = customData?.recentTransactions || [
    { name: "Swiggy - Food", amount: "-₹450", type: "debit", time: "Today, 1:30 PM" },
    { name: "Salary Credit", amount: "+₹85,000", type: "credit", time: "Feb 25" },
    { name: "Netflix", amount: "-₹649", type: "debit", time: "Feb 24" },
  ];

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-3" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">Hi {userName}</p>

      {/* Balance Card */}
      <div className="mt-3 rounded-xl p-4 text-white" style={{ background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}cc)` }}>
        <p className="text-[11px] text-white/70">Available Balance</p>
        <p className="text-2xl font-bold mt-1">{balance}</p>
        <div className="mt-3 flex items-center gap-1">
          <TrendingUp className="size-3 text-green-300" />
          <span className="text-[11px] text-green-300">+2.4% this month</span>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-4 flex gap-2">
        {(customData?.quickActions || ["Send", "Pay", "Invest", "More"]).map((action: string, i: number) => {
          const targets = ["fund_transfer_screen", "payment_screen", "investment_dashboard_screen", "search_filter_list"];
          return (
            <button key={action} className="flex flex-1 flex-col items-center gap-1 rounded-xl border border-gray-100 bg-gray-50 py-2.5 cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30 active:scale-[0.97]" onClick={() => onNavigate?.(targets[i] || "search_filter_list")}>
              <Wallet className="size-4" style={{ color: primaryColor }} />
              <span className="text-[10px] font-medium text-gray-600">{action}</span>
            </button>
          );
        })}
      </div>

      {/* Recent Transactions */}
      <div className="mt-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold text-gray-900">Recent</p>
          <button className="text-xs font-medium cursor-pointer hover:underline" style={{ color: primaryColor }} onClick={() => onNavigate?.("transaction_history_screen")}>See all</button>
        </div>
        <div className="space-y-2">
          {transactions.map((tx: any, i: number) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30" onClick={() => onNavigate?.("transaction_history_screen")}>
              <div className={`flex size-8 shrink-0 items-center justify-center rounded-full ${tx.type === "credit" ? "bg-green-50" : "bg-red-50"}`}>
                {tx.type === "credit"
                  ? <ArrowDownRight className="size-4 text-green-600" />
                  : <ArrowUpRight className="size-4 text-red-500" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{tx.name}</p>
                <p className="text-[11px] text-gray-500">{tx.time}</p>
              </div>
              <span className={`text-xs font-semibold ${tx.type === "credit" ? "text-green-600" : "text-red-500"}`}>
                {tx.amount}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Education Dashboard ─────────────────────────────────
function EducationDashboard({ primaryColor, customData, desktop, onNavigate }: { primaryColor: string; customData?: Record<string, any>; desktop: boolean; onNavigate?: (target: string) => void }) {
  const userName = customData?.userName || "Arjun";
  const courses = customData?.courses || [
    { name: "Data Structures & Algorithms", instructor: "Prof. Kumar", progress: 65, next: "Lecture 12: Graphs" },
    { name: "Advanced React", instructor: "Sarah Williams", progress: 40, next: "Module 5: Hooks" },
  ];

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-3" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">Hey {userName} <span className="text-base">📚</span></p>
      <p className="text-xs text-gray-500">Keep up the great work!</p>

      {/* Stats */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { label: "Courses", value: customData?.courseCount || "4", icon: BookOpen, color: primaryColor },
          { label: "Hours", value: customData?.hoursLearned || "32", icon: Clock, color: "#f59e0b" },
          { label: "Streak", value: customData?.streak || "7d", icon: Star, color: "#10b981" },
        ].map((s) => (
          <div key={s.label} className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 py-3">
            <s.icon className="size-4 mb-1" style={{ color: s.color }} />
            <span className="text-base font-bold text-gray-900">{s.value}</span>
            <span className="text-[10px] text-gray-500">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Continue Learning */}
      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">Continue Learning</p>
        <div className="space-y-2">
          {courses.map((course: any, i: number) => (
            <div key={i} className="rounded-xl border border-gray-100 bg-white p-3 cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30" onClick={() => onNavigate?.("lesson_player_screen")}>
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${primaryColor}15` }}>
                  <GraduationCap className="size-5" style={{ color: primaryColor }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{course.name}</p>
                  <p className="text-[11px] text-gray-500">{course.instructor}</p>
                </div>
              </div>
              {/* Progress bar */}
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-gray-100">
                  <div className="h-full rounded-full" style={{ width: `${course.progress}%`, backgroundColor: primaryColor }} />
                </div>
                <span className="text-[10px] font-medium text-gray-500">{course.progress}%</span>
              </div>
              <p className="mt-1.5 text-[11px]" style={{ color: primaryColor }}>Next: {course.next}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Food Dashboard ──────────────────────────────────────
function FoodDashboard({ primaryColor, customData, desktop, onNavigate }: { primaryColor: string; customData?: Record<string, any>; desktop: boolean; onNavigate?: (target: string) => void }) {
  const userName = customData?.userName || "Priya";
  const restaurants = customData?.nearbyRestaurants || [
    { name: "The Spice Garden", cuisine: "North Indian", rating: 4.3, time: "25 min", distance: "1.2 km" },
    { name: "Pizza House", cuisine: "Italian", rating: 4.5, time: "20 min", distance: "0.8 km" },
  ];

  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-3" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">Hey {userName} <span className="text-base">🍽️</span></p>
      <p className="text-xs text-gray-500">What would you like to eat?</p>

      {/* Search */}
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 cursor-pointer hover:ring-2 hover:ring-blue-400/30 transition-all" onClick={() => onNavigate?.("search_filter_list")}>
        <Utensils className="size-4 text-gray-400" />
        <span className="text-sm text-gray-400">Search for food or restaurants...</span>
      </div>

      {/* Categories */}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {(customData?.categories || ["Biryani", "Pizza", "Chinese", "Desserts", "Healthy"]).map((cat: string, i: number) => (
          <button key={cat} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${i === 0 ? "text-white" : "border border-gray-200 bg-white text-gray-600"}`}
            style={i === 0 ? { backgroundColor: primaryColor } : undefined}>
            {cat}
          </button>
        ))}
      </div>

      {/* Offer Banner */}
      <div className="mt-4 rounded-xl p-3" style={{ background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}cc)` }}>
        <p className="text-xs text-white font-bold">{customData?.offerTitle || "Flat 50% OFF on first order"}</p>
        <p className="text-[10px] text-white/70 mt-0.5">Use code WELCOME50</p>
      </div>

      {/* Nearby */}
      <div className="mt-4">
        <p className="text-sm font-semibold text-gray-900 mb-2">Near You</p>
        <div className="space-y-2">
          {restaurants.map((r: any, i: number) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30" onClick={() => onNavigate?.("detail_profile")}>
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gray-100">
                <Utensils className="size-5 text-gray-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">{r.name}</p>
                <p className="text-[11px] text-gray-500">{r.cuisine} · {r.distance}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="flex items-center gap-0.5 text-[11px] font-medium text-amber-600">
                    <Star className="size-3 fill-amber-500 text-amber-500" />{r.rating}
                  </span>
                  <span className="text-[11px] text-gray-400">{r.time}</span>
                </div>
              </div>
              <ChevronRight className="size-4 text-gray-400 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Logistics Dashboard ─────────────────────────────────
function LogisticsDashboard({ primaryColor, customData, desktop, onNavigate }: { primaryColor: string; customData?: Record<string, any>; desktop: boolean; onNavigate?: (target: string) => void }) {
  const userName = customData?.userName || "Amit";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-3" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">Hi {userName}</p>
      <p className="text-xs text-gray-500">{customData?.subtitle || "3 deliveries in progress"}</p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { label: "In Transit", value: customData?.inTransit || "3", icon: Truck, color: primaryColor },
          { label: "Delivered", value: customData?.delivered || "12", icon: Package, color: "#10b981" },
          { label: "Pending", value: customData?.pending || "5", icon: Clock, color: "#f59e0b" },
        ].map((s) => (
          <div key={s.label} className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 py-3">
            <s.icon className="size-4 mb-1" style={{ color: s.color }} />
            <span className="text-base font-bold text-gray-900">{s.value}</span>
            <span className="text-[10px] text-gray-500">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="mt-5">
        <p className="text-sm font-semibold text-gray-900 mb-2">Active Shipments</p>
        {(customData?.shipments || [
          { id: "SH-4521", from: "Mumbai", to: "Delhi", status: "In Transit", eta: "Feb 28" },
          { id: "SH-4519", from: "Bangalore", to: "Chennai", status: "Out for Delivery", eta: "Today" },
        ]).map((s: any, i: number) => (
          <div key={i} className="mb-2 flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30" onClick={() => onNavigate?.("order_tracking_screen")}>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${primaryColor}15` }}>
              <Truck className="size-4" style={{ color: primaryColor }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900">{s.id}</p>
              <p className="text-[11px] text-gray-500">{s.from} → {s.to}</p>
              <p className="text-[10px] font-medium mt-0.5" style={{ color: primaryColor }}>{s.status} · ETA: {s.eta}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── HR Dashboard ────────────────────────────────────────
function HRDashboard({ primaryColor, customData, desktop, onNavigate }: { primaryColor: string; customData?: Record<string, any>; desktop: boolean; onNavigate?: (target: string) => void }) {
  const userName = customData?.userName || "Neha";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-3" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">Good Morning, {userName}</p>
      <p className="text-xs text-gray-500">Friday, Feb 28</p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { label: "Leave Bal", value: customData?.leaveBalance || "8", icon: Calendar, color: primaryColor },
          { label: "Team", value: customData?.teamSize || "12", icon: Users, color: "#8b5cf6" },
          { label: "Pending", value: customData?.pendingApprovals || "3", icon: ClipboardList, color: "#f59e0b" },
        ].map((s) => (
          <div key={s.label} className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 py-3">
            <s.icon className="size-4 mb-1" style={{ color: s.color }} />
            <span className="text-base font-bold text-gray-900">{s.value}</span>
            <span className="text-[10px] text-gray-500">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex gap-2">
        {[
          { label: "Apply Leave", target: "leave_request_screen" },
          { label: "Timesheet", target: "timesheet_screen" },
          { label: "Payslips", target: "payslip_screen" },
        ].map(({ label, target }) => (
          <button key={label} className="flex-1 rounded-lg py-2 text-xs font-medium text-white cursor-pointer transition-transform active:scale-[0.97]" style={{ backgroundColor: primaryColor }} onClick={() => onNavigate?.(target)}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        <p className="text-sm font-semibold text-gray-900 mb-2">Announcements</p>
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
          <p className="text-sm font-medium text-gray-900">{customData?.announcement?.title || "Town Hall Meeting"}</p>
          <p className="text-[11px] text-gray-500">{customData?.announcement?.details || "March 1st at 3:00 PM · All Hands"}</p>
        </div>
      </div>
    </div>
  );
}

// ─── Generic Fallback Dashboard ──────────────────────────
function GenericDashboard({ primaryColor, customData, desktop, items, title, onNavigate }: { primaryColor: string; customData?: Record<string, any>; desktop: boolean; items: any[]; title?: string; onNavigate?: (target: string) => void }) {
  const userName = customData?.userName || "User";
  return (
    <div className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-3" : "px-5 pt-4 pb-2"}`}>
      <p className="text-lg font-bold text-gray-900">Hi {userName} <span className="text-base">👋</span></p>
      <p className="text-xs text-gray-500">{customData?.subtitle || "Ready for a great day?"}</p>

      <div className={`mt-4 grid gap-2 ${desktop ? "grid-cols-4" : "grid-cols-3"}`}>
        {[
          { label: "Tasks", value: customData?.tasksCount || "12", icon: Calendar, color: primaryColor },
          { label: "Hours", value: customData?.hoursCount || "24", icon: Clock, color: "#f59e0b" },
          { label: "Rating", value: customData?.rating || "4.9", icon: Star, color: "#10b981" },
        ].map((s) => (
          <div key={s.label} className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 py-3">
            <s.icon className="size-4 mb-1" style={{ color: s.color }} />
            <span className="text-base font-bold text-gray-900">{s.value}</span>
            <span className="text-[10px] text-gray-500">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold text-gray-900">Upcoming</p>
          <button className="text-xs font-medium cursor-pointer hover:underline" style={{ color: primaryColor }} onClick={() => onNavigate?.("search_filter_list")}>See all</button>
        </div>
        <div className="space-y-2">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 cursor-pointer transition-all hover:ring-2 hover:ring-blue-400/30" onClick={() => onNavigate?.("detail_profile")}>
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg text-white text-xs font-bold" style={{ backgroundColor: primaryColor }}>
                {item.name?.charAt(0) || "?"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                <p className="text-[11px] text-gray-500">{item.time} · {item.provider}</p>
              </div>
              <ChevronRight className="size-4 text-gray-400 shrink-0" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 mb-2">
        <p className="text-sm font-semibold text-gray-900 mb-2">Quick Actions</p>
        <div className="flex gap-2">
          {(customData?.quickActions || ["Create", "Browse", "Messages"]).map((label: string) => (
            <button key={label} className="flex-1 rounded-lg py-2 text-xs font-medium text-white cursor-pointer transition-transform active:scale-[0.97]" style={{ backgroundColor: primaryColor }} onClick={() => onNavigate?.("search_filter_list")}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────

const DEFAULT_ITEMS = [
  { name: "Yoga Session", time: "Today, 10:00 AM", provider: "Maya R." },
  { name: "Nutrition Consult", time: "Tomorrow, 2:30 PM", provider: "Dr. James K." },
  { name: "Deep Tissue Massage", time: "Fri, 11:00 AM", provider: "Lena T." },
];

export function HomeDashboard({
  title = "App",
  primaryColor = "#3b82f6",
  items = DEFAULT_ITEMS,
  variant = "mobile",
  projectName,
  clientName,
  industry,
  appName,
  appType,
  customData,
  onNavigate,
}: HomeDashboardProps) {
  const desktop = variant === "desktop";
  const detectedIndustry = detectIndustry(industry, projectName || title, appName);
  const appRole = detectAppRole(appName, appType);

  // Route to domain-specific dashboard
  if (detectedIndustry === "healthcare") {
    if (appRole === "provider") {
      return <HealthcareDoctorDashboard primaryColor={primaryColor} customData={customData} desktop={desktop} onNavigate={onNavigate} />;
    }
    return <HealthcarePatientDashboard primaryColor={primaryColor} customData={customData} desktop={desktop} onNavigate={onNavigate} />;
  }

  if (detectedIndustry === "ecommerce") {
    return <EcommerceDashboard primaryColor={primaryColor} customData={customData} desktop={desktop} onNavigate={onNavigate} />;
  }

  if (detectedIndustry === "fintech" || detectedIndustry === "banking") {
    return <FintechDashboard primaryColor={primaryColor} customData={customData} desktop={desktop} onNavigate={onNavigate} />;
  }

  if (detectedIndustry === "education") {
    return <EducationDashboard primaryColor={primaryColor} customData={customData} desktop={desktop} onNavigate={onNavigate} />;
  }

  if (detectedIndustry === "food") {
    return <FoodDashboard primaryColor={primaryColor} customData={customData} desktop={desktop} onNavigate={onNavigate} />;
  }

  if (detectedIndustry === "logistics") {
    return <LogisticsDashboard primaryColor={primaryColor} customData={customData} desktop={desktop} onNavigate={onNavigate} />;
  }

  if (detectedIndustry === "hr") {
    return <HRDashboard primaryColor={primaryColor} customData={customData} desktop={desktop} onNavigate={onNavigate} />;
  }

  // Generic fallback (uses items prop for backward compat)
  return <GenericDashboard primaryColor={primaryColor} customData={customData} desktop={desktop} items={items} title={title} onNavigate={onNavigate} />;
}
