"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Home, Search, CalendarDays, User, MapPin, MessageCircle } from "lucide-react";

import { useTheme } from "@/components/ThemeProvider";
import { PhoneFrame } from "./PhoneFrame";
import { SplashScreen } from "./templates/SplashScreen";
import { LoginScreen } from "./templates/LoginScreen";
import { SignUpForm } from "./templates/SignUpForm";
import { OnboardingSteps } from "./templates/OnboardingSteps";
import { HomeDashboard } from "./templates/HomeDashboard";
import { SearchFilterList } from "./templates/SearchFilterList";
import { MapViewScreen } from "./templates/MapViewScreen";
import { DetailProfile } from "./templates/DetailProfile";
import { BookingFlow } from "./templates/BookingFlow";
import { PaymentScreen } from "./templates/PaymentScreen";
import { ChatThread } from "./templates/ChatThread";
import { ProfileEdit } from "./templates/ProfileEdit";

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

// ─── Template registry ──────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TEMPLATE_MAP: Record<string, React.FC<{ title?: string; primaryColor?: string; items?: any[] }>> = {
  splash_screen: SplashScreen,
  login_screen: LoginScreen,
  signup_form: SignUpForm,
  onboarding_steps: OnboardingSteps,
  home_dashboard: HomeDashboard,
  search_filter_list: SearchFilterList,
  map_view: MapViewScreen,
  detail_profile: DetailProfile,
  booking_flow: BookingFlow,
  payment_screen: PaymentScreen,
  chat_thread: ChatThread,
  profile_edit: ProfileEdit,
};

// Tab config — maps template names to bottom nav tabs
const TAB_CONFIG: {
  key: string;
  label: string;
  icon: typeof Home;
  templates: string[];
}[] = [
  { key: "home", label: "Home", icon: Home, templates: ["home_dashboard", "splash_screen", "onboarding_steps"] },
  { key: "search", label: "Search", icon: Search, templates: ["search_filter_list", "map_view"] },
  { key: "book", label: "Book", icon: CalendarDays, templates: ["booking_flow", "detail_profile"] },
  { key: "chat", label: "Chat", icon: MessageCircle, templates: ["chat_thread"] },
  { key: "profile", label: "Profile", icon: User, templates: ["profile_edit", "payment_screen", "login_screen", "signup_form"] },
];

// Default screens when no config is provided
const DEFAULT_SCREENS: ScreenConfig[] = [
  { id: "splash", template: "splash_screen" },
  { id: "login", template: "login_screen" },
  { id: "home", template: "home_dashboard" },
  { id: "search", template: "search_filter_list" },
  { id: "booking", template: "booking_flow" },
  { id: "payment", template: "payment_screen" },
];

// ─── Component ──────────────────────────────────────────

export function PrototypeRenderer({
  config,
  enabledFeatureIds,
}: {
  config?: PrototypeConfig;
  enabledFeatureIds?: Set<string>;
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

  // Determine which tabs are available based on visible screens
  const visibleTabs = useMemo(() => {
    const templateSet = new Set(visibleScreens.map((s) => s.template));
    return TAB_CONFIG.filter((tab) =>
      tab.templates.some((t) => templateSet.has(t))
    );
  }, [visibleScreens]);

  // Find the screen to render for the active tab
  const activeScreen = useMemo(() => {
    const tab = TAB_CONFIG.find((t) => t.key === activeTab);
    if (!tab) return visibleScreens[0];
    // Find a visible screen matching this tab's templates
    return (
      visibleScreens.find((s) => tab.templates.includes(s.template)) ||
      visibleScreens[0]
    );
  }, [activeTab, visibleScreens]);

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
