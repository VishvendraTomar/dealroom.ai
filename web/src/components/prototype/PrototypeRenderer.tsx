"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Home,
  Search,
  CalendarDays,
  User,
  CreditCard,
  MessageCircle,
  Map,
  ShoppingBag,
  ShoppingCart,
  Settings,
  Bell,
  ClipboardList,
  Clock,
  Image,
  Video,
  BarChart3,
  type LucideIcon,
} from "lucide-react";

import { useTheme } from "@/components/ThemeProvider";
import { PhoneFrame } from "./PhoneFrame";

// ─── Template imports ─────────────────────────────────
import { SplashScreen } from "./templates/SplashScreen";
import { LoginScreen } from "./templates/LoginScreen";
import { SignUpForm } from "./templates/SignUpForm";
import { OnboardingSteps } from "./templates/OnboardingSteps";
import { HomeDashboard } from "./templates/HomeDashboard";
import { SearchFilterList } from "./templates/SearchFilterList";
import { MapView } from "./templates/MapView";
import { DetailProfile } from "./templates/DetailProfile";
import { BookingFlow } from "./templates/BookingFlow";
import { PaymentScreen } from "./templates/PaymentScreen";
import { ChatThread } from "./templates/ChatThread";
import { ProfileEdit } from "./templates/ProfileEdit";
import { AdminDashboard } from "./templates/AdminDashboard";
import { AnalyticsChart } from "./templates/AnalyticsChart";
import { ProductDetail } from "./templates/ProductDetail";
import { CartCheckout } from "./templates/CartCheckout";
import { SettingsScreen } from "./templates/SettingsScreen";
import { NotificationCenter } from "./templates/NotificationCenter";
import { FormWizard } from "./templates/FormWizard";
import { TimelineFeed } from "./templates/TimelineFeed";
import { MediaGallery } from "./templates/MediaGallery";
import { VideoCall } from "./templates/VideoCall";

// ─── Types ──────────────────────────────────────────────

export interface ScreenConfig {
  id: string;
  template: string;
  props?: Record<string, unknown>;
  feature_id?: string | null;
}

export interface PrototypeConfig {
  screens?: ScreenConfig[];
  mapping?: { module_id: string; screen_template: string; props?: Record<string, unknown> }[];
  primaryColor?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type TemplateComponent = React.FC<{ title?: string; primaryColor?: string; items?: any[]; variant?: "mobile" | "desktop" }>;

// ─── Template registry (all 22) ─────────────────────────

export const TEMPLATE_MAP: Record<string, TemplateComponent> = {
  // Original 6
  splash_screen: SplashScreen,
  login_screen: LoginScreen,
  home_dashboard: HomeDashboard,
  search_filter_list: SearchFilterList,
  booking_flow: BookingFlow,
  payment_screen: PaymentScreen,
  // Phase 1: Previously missing 6
  signup_form: SignUpForm,
  onboarding_steps: OnboardingSteps,
  map_view: MapView,
  detail_profile: DetailProfile,
  chat_thread: ChatThread,
  profile_edit: ProfileEdit,
  // Phase 2: New domain templates
  admin_dashboard: AdminDashboard,
  analytics_chart: AnalyticsChart,
  product_detail: ProductDetail,
  cart_checkout: CartCheckout,
  settings_screen: SettingsScreen,
  notification_center: NotificationCenter,
  form_wizard: FormWizard,
  timeline_feed: TimelineFeed,
  media_gallery: MediaGallery,
  video_call: VideoCall,
};

// ─── Dynamic nav: template → tab mapping ────────────────

interface NavEntry {
  tab: string;
  label: string;
  icon: LucideIcon;
  priority: number;
}

const TEMPLATE_NAV: Record<string, NavEntry> = {
  // Home-like screens
  home_dashboard:       { tab: "home",     label: "Home",     icon: Home,          priority: 1 },
  admin_dashboard:      { tab: "home",     label: "Home",     icon: Home,          priority: 1 },
  splash_screen:        { tab: "home",     label: "Home",     icon: Home,          priority: 1 },
  // Search & discovery
  search_filter_list:   { tab: "search",   label: "Search",   icon: Search,        priority: 2 },
  // Explore / map
  map_view:             { tab: "explore",  label: "Explore",  icon: Map,           priority: 3 },
  // Commerce
  product_detail:       { tab: "shop",     label: "Shop",     icon: ShoppingBag,   priority: 3 },
  // Booking
  booking_flow:         { tab: "book",     label: "Book",     icon: CalendarDays,  priority: 4 },
  // Cart
  cart_checkout:        { tab: "cart",     label: "Cart",     icon: ShoppingCart,   priority: 4 },
  // Chat
  chat_thread:          { tab: "chat",     label: "Chat",     icon: MessageCircle, priority: 5 },
  // Payments
  payment_screen:       { tab: "pay",      label: "Pay",      icon: CreditCard,    priority: 6 },
  // Analytics
  analytics_chart:      { tab: "stats",    label: "Stats",    icon: BarChart3,     priority: 6 },
  // Notifications
  notification_center:  { tab: "alerts",   label: "Alerts",   icon: Bell,          priority: 6 },
  // Forms
  form_wizard:          { tab: "forms",    label: "Forms",    icon: ClipboardList, priority: 6 },
  // Timeline
  timeline_feed:        { tab: "timeline", label: "Activity", icon: Clock,         priority: 6 },
  // Media
  media_gallery:        { tab: "gallery",  label: "Gallery",  icon: Image,         priority: 6 },
  // Video
  video_call:           { tab: "call",     label: "Call",     icon: Video,         priority: 6 },
  // Profile-like
  detail_profile:       { tab: "profile",  label: "Profile",  icon: User,          priority: 7 },
  profile_edit:         { tab: "profile",  label: "Profile",  icon: User,          priority: 7 },
  settings_screen:      { tab: "profile",  label: "Profile",  icon: Settings,      priority: 7 },
  // Auth (low priority for nav)
  login_screen:         { tab: "profile",  label: "Profile",  icon: User,          priority: 8 },
  signup_form:          { tab: "profile",  label: "Profile",  icon: User,          priority: 8 },
  onboarding_steps:     { tab: "profile",  label: "Profile",  icon: User,          priority: 8 },
};

const MAX_TABS = 5;

// Default screens when no config is provided
const DEFAULT_SCREENS: ScreenConfig[] = [
  { id: "splash", template: "splash_screen" },
  { id: "login", template: "login_screen" },
  { id: "home", template: "home_dashboard" },
  { id: "search", template: "search_filter_list" },
  { id: "booking", template: "booking_flow" },
  { id: "payment", template: "payment_screen" },
];

// ─── Build dynamic tabs from visible screens ────────────

function buildDynamicTabs(
  visibleScreens: ScreenConfig[],
): { key: string; label: string; icon: LucideIcon; templates: string[] }[] {
  // Collect unique tabs from visible screens
  const tabMap: Record<string, { label: string; icon: LucideIcon; priority: number; templates: string[] }> = {};

  for (const screen of visibleScreens) {
    const nav = TEMPLATE_NAV[screen.template];
    if (!nav) continue;

    const existing = tabMap[nav.tab];
    if (existing) {
      if (!existing.templates.includes(screen.template)) {
        existing.templates.push(screen.template);
      }
      if (nav.priority < existing.priority) {
        existing.icon = nav.icon;
        existing.label = nav.label;
        existing.priority = nav.priority;
      }
    } else {
      tabMap[nav.tab] = {
        label: nav.label,
        icon: nav.icon,
        priority: nav.priority,
        templates: [screen.template],
      };
    }
  }

  // Sort by priority and take top MAX_TABS
  return Object.entries(tabMap)
    .sort((a, b) => a[1].priority - b[1].priority)
    .slice(0, MAX_TABS)
    .map(([key, val]) => ({ key, label: val.label, icon: val.icon, templates: val.templates }));
}

// ─── Component ──────────────────────────────────────────

export function PrototypeRenderer({
  config,
  enabledFeatureIds,
  variant = "mobile",
}: {
  config?: PrototypeConfig;
  enabledFeatureIds?: Set<string>;
  variant?: "mobile" | "desktop";
}) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const [activeTab, setActiveTab] = useState("home");
  const [direction, setDirection] = useState(0);

  const primaryColor = config?.primaryColor || "#3b82f6";

  // Build visible screens from config + enabled features
  const visibleScreens = useMemo(() => {
    let screens = config?.screens;

    // If no screens array, build from mapping
    if (!screens && config?.mapping) {
      screens = config.mapping.map((m, i) => ({
        id: `screen-${i}`,
        template: m.screen_template,
        props: m.props,
      }));
    }

    // Fallback to defaults
    if (!screens || screens.length === 0) {
      screens = DEFAULT_SCREENS;
    }

    // Filter by enabled features if feature_id is set on screens
    if (enabledFeatureIds && enabledFeatureIds.size > 0) {
      screens = screens.filter(
        (s) => !s.feature_id || enabledFeatureIds.has(s.feature_id)
      );
    }

    return screens;
  }, [config, enabledFeatureIds]);

  // Dynamic tabs from visible screens
  const visibleTabs = useMemo(
    () => buildDynamicTabs(visibleScreens),
    [visibleScreens],
  );

  // Find the screen to render for the active tab
  const activeScreen = useMemo(() => {
    const tab = visibleTabs.find((t) => t.key === activeTab);
    if (!tab) return visibleScreens[0];
    return (
      visibleScreens.find((s) => tab.templates.includes(s.template)) ||
      visibleScreens[0]
    );
  }, [activeTab, visibleScreens, visibleTabs]);

  // If active tab got removed (feature toggled off), reset to first available
  const effectiveTab = visibleTabs.find((t) => t.key === activeTab)
    ? activeTab
    : visibleTabs[0]?.key || "home";

  if (effectiveTab !== activeTab) {
    setActiveTab(effectiveTab);
  }

  const handleTabChange = (key: string) => {
    const currentIdx = visibleTabs.findIndex((t) => t.key === activeTab);
    const nextIdx = visibleTabs.findIndex((t) => t.key === key);
    setDirection(nextIdx > currentIdx ? 1 : -1);
    setActiveTab(key);
  };

  // Render the screen template
  const ScreenComponent = activeScreen
    ? TEMPLATE_MAP[activeScreen.template]
    : null;

  return (
    <PhoneFrame>
      <div className={`flex h-full flex-col ${dark ? "proto-dark" : ""}`}>
        {/* Screen area */}
        <div className="relative flex-1 overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.div
              key={activeScreen?.id || "empty"}
              custom={direction}
              initial={{ x: direction > 0 ? 200 : -200, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: direction > 0 ? -200 : 200, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="absolute inset-0"
            >
              {ScreenComponent ? (
                <ScreenComponent
                  title={activeScreen?.props?.title as string | undefined}
                  primaryColor={primaryColor}
                  items={activeScreen?.props?.items as unknown[] | undefined}
                  variant={variant}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-400">
                  No screen available
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom tab navigation */}
        <div className={`shrink-0 border-t px-2 pb-4 pt-1.5 ${dark ? "border-slate-700 bg-slate-900" : "border-gray-100 bg-white"}`}>
          <div className="flex items-center justify-around">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.key === effectiveTab;
              return (
                <button
                  key={tab.key}
                  onClick={() => handleTabChange(tab.key)}
                  className="flex flex-col items-center gap-0.5 px-2 py-1"
                >
                  <Icon
                    className="size-5"
                    style={{ color: isActive ? primaryColor : "#9ca3af" }}
                    strokeWidth={isActive ? 2.5 : 2}
                  />
                  <span
                    className="text-[9px] font-medium"
                    style={{ color: isActive ? primaryColor : "#9ca3af" }}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}
