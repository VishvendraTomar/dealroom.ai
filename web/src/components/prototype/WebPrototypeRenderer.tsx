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
  KeyRound,
  Smartphone,
  Package,
  Table2,
  Upload,
  FileText,
  BookOpen,
  GraduationCap,
  Building2,
  Eye,
  Play,
  Heart,
  Users,
  Thermometer,
  AlertTriangle,
  Wifi,
  Wallet,
  ArrowLeftRight,
  Shield,
  Briefcase,
  Truck,
  UtensilsCrossed,
  Plane,
  Bed,
  Star,
  type LucideIcon,
  PanelLeftClose,
  PanelLeft,
  ChevronLeft,
} from "lucide-react";

import { useTheme } from "@/components/ThemeProvider";
import { BrowserFrame } from "./BrowserFrame";
import {
  TEMPLATE_MAP,
  type ScreenConfig,
  type PrototypeConfig,
} from "./PrototypeRenderer";

// ─── Sidebar nav config ─────────────────────────────────

interface SidebarEntry {
  section: string;
  icon: LucideIcon;
  priority: number;
}

const TEMPLATE_SIDEBAR: Record<string, SidebarEntry> = {
  home_dashboard:       { section: "Main",        icon: Home,          priority: 1 },
  admin_dashboard:      { section: "Main",        icon: Home,          priority: 1 },
  splash_screen:        { section: "Main",        icon: Home,          priority: 1 },
  search_filter_list:   { section: "Main",        icon: Search,        priority: 2 },
  map_view:             { section: "Main",        icon: Map,           priority: 3 },
  product_detail:       { section: "Main",        icon: ShoppingBag,   priority: 4 },
  booking_flow:         { section: "Manage",      icon: CalendarDays,  priority: 5 },
  cart_checkout:        { section: "Manage",      icon: ShoppingCart,   priority: 6 },
  payment_screen:       { section: "Manage",      icon: CreditCard,    priority: 7 },
  form_wizard:          { section: "Manage",      icon: ClipboardList, priority: 8 },
  analytics_chart:      { section: "Manage",      icon: BarChart3,     priority: 9 },
  timeline_feed:        { section: "Manage",      icon: Clock,         priority: 10 },
  chat_thread:          { section: "Communicate", icon: MessageCircle, priority: 11 },
  notification_center:  { section: "Communicate", icon: Bell,          priority: 12 },
  video_call:           { section: "Communicate", icon: Video,         priority: 13 },
  media_gallery:        { section: "Communicate", icon: Image,         priority: 14 },
  detail_profile:       { section: "Account",     icon: User,          priority: 15 },
  profile_edit:         { section: "Account",     icon: User,          priority: 16 },
  settings_screen:      { section: "Account",     icon: Settings,      priority: 17 },
  login_screen:         { section: "Account",     icon: User,          priority: 18 },
  signup_form:          { section: "Account",     icon: User,          priority: 18 },
  onboarding_steps:     { section: "Account",     icon: User,          priority: 18 },
  // Phase 3: New template sidebar entries
  otp_screen:                { section: "Account",     icon: Smartphone,    priority: 18 },
  forgot_password_screen:    { section: "Account",     icon: KeyRound,      priority: 18 },
  calendar_screen:           { section: "Manage",      icon: CalendarDays,  priority: 5 },
  appointment_list_screen:   { section: "Manage",      icon: CalendarDays,  priority: 6 },
  order_tracking_screen:     { section: "Manage",      icon: Package,       priority: 7 },
  table_view_screen:         { section: "Main",        icon: Table2,        priority: 4 },
  file_upload_screen:        { section: "Manage",      icon: Upload,        priority: 8 },
  report_screen:             { section: "Manage",      icon: FileText,      priority: 9 },
  // Phase 4: Education templates
  course_list_screen:        { section: "Main",        icon: BookOpen,      priority: 2 },
  lesson_player_screen:      { section: "Main",        icon: Play,          priority: 3 },
  quiz_screen:               { section: "Main",        icon: GraduationCap, priority: 4 },
  student_dashboard_screen:  { section: "Main",        icon: Home,          priority: 1 },
  classroom_screen:          { section: "Communicate", icon: Video,         priority: 11 },
  // Phase 4: Real Estate templates
  property_list_screen:      { section: "Main",        icon: Building2,     priority: 2 },
  property_detail_screen:    { section: "Main",        icon: Building2,     priority: 3 },
  virtual_tour_screen:       { section: "Main",        icon: Eye,           priority: 4 },
  // Banking & Fintech
  account_overview_screen:     { section: "Main",        icon: Wallet,        priority: 1 },
  transaction_history_screen:  { section: "Main",        icon: Clock,         priority: 2 },
  fund_transfer_screen:        { section: "Manage",      icon: ArrowLeftRight, priority: 5 },
  card_management_screen:      { section: "Manage",      icon: CreditCard,    priority: 6 },
  kyc_verification_screen:     { section: "Account",     icon: Shield,        priority: 16 },
  loan_application_screen:     { section: "Manage",      icon: FileText,      priority: 7 },
  investment_dashboard_screen: { section: "Main",        icon: BarChart3,     priority: 3 },
  bill_payment_screen:         { section: "Manage",      icon: CreditCard,    priority: 8 },
  // Insurance
  policy_list_screen:          { section: "Main",        icon: Shield,        priority: 1 },
  claim_submission_screen:     { section: "Manage",      icon: ClipboardList, priority: 6 },
  policy_detail_screen:        { section: "Main",        icon: Shield,        priority: 2 },
  // E-Commerce (extended)
  product_grid_screen:         { section: "Main",        icon: ShoppingBag,   priority: 2 },
  order_history_screen:        { section: "Manage",      icon: Package,       priority: 7 },
  seller_dashboard_screen:     { section: "Main",        icon: Home,          priority: 1 },
  review_screen:               { section: "Communicate", icon: Star,          priority: 14 },
  // Logistics & Delivery
  delivery_tracking_screen:    { section: "Main",        icon: Map,           priority: 2 },
  driver_dashboard_screen:     { section: "Main",        icon: Truck,         priority: 1 },
  warehouse_screen:            { section: "Main",        icon: Package,       priority: 3 },
  // Food & Restaurant
  menu_screen:                 { section: "Main",        icon: UtensilsCrossed, priority: 1 },
  order_status_screen:         { section: "Manage",      icon: Clock,         priority: 5 },
  restaurant_list_screen:      { section: "Main",        icon: Search,        priority: 2 },
  table_reservation_screen:    { section: "Manage",      icon: CalendarDays,  priority: 6 },
  // Travel & Hospitality
  flight_search_screen:        { section: "Main",        icon: Plane,         priority: 2 },
  hotel_list_screen:           { section: "Main",        icon: Bed,           priority: 3 },
  booking_summary_screen:      { section: "Manage",      icon: ClipboardList, priority: 5 },
  itinerary_screen:            { section: "Main",        icon: Map,           priority: 4 },
  // HR & Workforce
  employee_directory_screen:   { section: "Main",        icon: Users,         priority: 2 },
  leave_request_screen:        { section: "Manage",      icon: CalendarDays,  priority: 5 },
  timesheet_screen:            { section: "Manage",      icon: Clock,         priority: 6 },
  payslip_screen:              { section: "Account",     icon: Briefcase,     priority: 15 },
  // Social & Community
  feed_screen:               { section: "Main",        icon: Heart,         priority: 1 },
  story_view_screen:         { section: "Main",        icon: Eye,           priority: 2 },
  group_list_screen:         { section: "Communicate", icon: Users,         priority: 11 },
  event_screen:              { section: "Main",        icon: CalendarDays,  priority: 5 },
  // Phase 5: IoT & Smart Home templates
  device_grid_screen:        { section: "Main",        icon: Wifi,          priority: 1 },
  device_control_screen:     { section: "Manage",      icon: Thermometer,   priority: 5 },
  alerts_screen:             { section: "Communicate", icon: AlertTriangle, priority: 12 },
};

const SECTION_ORDER = ["Main", "Manage", "Communicate", "Account"];

// Readable label from template id
function templateLabel(template: string): string {
  return template
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// Default screens
const DEFAULT_SCREENS: ScreenConfig[] = [
  { id: "splash", template: "splash_screen" },
  { id: "login", template: "login_screen" },
  { id: "home", template: "home_dashboard" },
  { id: "search", template: "search_filter_list" },
  { id: "booking", template: "booking_flow" },
  { id: "payment", template: "payment_screen" },
];

// ─── Component ──────────────────────────────────────────

const WEB_BACK_TOKEN = "__back__";

export function WebPrototypeRenderer({
  config,
  enabledFeatureIds,
  appName = "App Preview",
}: {
  config?: PrototypeConfig;
  enabledFeatureIds?: Set<string>;
  appName?: string;
}) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const [activeScreenId, setActiveScreenId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  // Navigation state
  const [navigationHistory, setNavigationHistory] = useState<string[]>([]);

  const primaryColor = config?.primaryColor || "#3b82f6";

  // Build visible screens (deduplicated by id)
  const visibleScreens = useMemo(() => {
    let screens = config?.screens;

    if (!screens && config?.mapping) {
      screens = config.mapping.map((m, i) => ({
        id: `screen-${i}`,
        template: m.screen_template,
        props: m.props,
      }));
    }

    if (!screens || screens.length === 0) {
      screens = DEFAULT_SCREENS;
    }

    if (enabledFeatureIds && enabledFeatureIds.size > 0) {
      screens = screens.filter(
        (s) => !s.feature_id || enabledFeatureIds.has(s.feature_id)
      );
    }

    // Deduplicate by screen id — backend can produce duplicates when
    // multiple features map to the same screen template
    const seen = new Set<string>();
    return screens.filter((s) => {
      if (seen.has(s.id)) return false;
      seen.add(s.id);
      return true;
    });
  }, [config, enabledFeatureIds]);

  // Build sidebar navigation grouped by section
  const sidebarSections = useMemo(() => {
    type SidebarItem = { screen: ScreenConfig; icon: LucideIcon; label: string; priority: number };
    const sections: Record<string, SidebarItem[]> = {};

    for (const screen of visibleScreens) {
      const entry = TEMPLATE_SIDEBAR[screen.template];
      if (!entry) continue;

      const list = sections[entry.section] || [];
      list.push({
        screen,
        icon: entry.icon,
        label: (screen.props?.title as string) || templateLabel(screen.template),
        priority: entry.priority,
      });
      sections[entry.section] = list;
    }

    // Sort items in each section by priority
    for (const key of Object.keys(sections)) {
      sections[key].sort((a: SidebarItem, b: SidebarItem) => a.priority - b.priority);
    }

    return SECTION_ORDER
      .filter((s) => s in sections)
      .map((s) => ({ section: s, items: sections[s] }));
  }, [visibleScreens]);

  // ─── Navigation helpers ──────────────────────────────
  const resolveScreen = (templateOrId: string) =>
    visibleScreens.find((s) => s.template === templateOrId || s.id === templateOrId);

  const handleBack = () => {
    if (navigationHistory.length === 0) return;
    const prev = navigationHistory[navigationHistory.length - 1];
    setNavigationHistory((h) => h.slice(0, -1));
    setActiveScreenId(prev);
  };

  const handleNavigate = (target: string) => {
    if (target === WEB_BACK_TOKEN) {
      handleBack();
      return;
    }
    const targetScreen = resolveScreen(target);
    if (!targetScreen) return;
    const currentId = activeScreenId || visibleScreens[0]?.id;
    if (currentId) {
      setNavigationHistory((prev) => [...prev, currentId]);
    }
    setActiveScreenId(targetScreen.id);
  };

  const handleSidebarClick = (screenId: string) => {
    setActiveScreenId(screenId);
    setNavigationHistory([]);
  };

  // Current active screen
  const currentScreen = useMemo(() => {
    if (activeScreenId) {
      const found = visibleScreens.find((s) => s.id === activeScreenId);
      if (found) return found;
    }
    return visibleScreens[0] ?? null;
  }, [activeScreenId, visibleScreens]);

  const screenIndex = currentScreen
    ? visibleScreens.findIndex((s) => s.id === currentScreen.id)
    : 0;

  const ScreenComponent = currentScreen ? TEMPLATE_MAP[currentScreen.template] : null;

  return (
    <BrowserFrame url={`${appName.toLowerCase().replace(/\s+/g, "")}.app`}>
      <div className="flex h-[500px]">
        {/* Sidebar */}
        <div
          className={`shrink-0 border-r flex flex-col transition-all duration-200 ${
            collapsed ? "w-14" : "w-52"
          } ${dark ? "border-slate-700 bg-slate-800/50" : "border-gray-100 bg-gray-50/80"}`}
        >
          {/* App name + collapse toggle */}
          <div className={`flex items-center gap-2 border-b px-3 py-3 ${
            dark ? "border-slate-700" : "border-gray-100"
          }`}>
            {!collapsed && (
              <div
                className="flex size-7 items-center justify-center rounded-lg text-white text-xs font-bold"
                style={{ backgroundColor: primaryColor }}
              >
                {appName.charAt(0)}
              </div>
            )}
            {!collapsed && (
              <span className={`text-sm font-semibold truncate flex-1 ${dark ? "text-white" : "text-gray-900"}`}>
                {appName}
              </span>
            )}
            <button
              onClick={() => setCollapsed(!collapsed)}
              className={`shrink-0 p-1 rounded ${dark ? "text-slate-400 hover:text-white" : "text-gray-400 hover:text-gray-700"}`}
            >
              {collapsed ? <PanelLeft className="size-4" /> : <PanelLeftClose className="size-4" />}
            </button>
          </div>

          {/* Nav sections */}
          <div className="flex-1 overflow-y-auto py-2">
            {sidebarSections.map(({ section, items }) => (
              <div key={section} className="mb-2">
                {!collapsed && (
                  <p className={`px-3 py-1 text-[10px] font-medium uppercase tracking-wider ${
                    dark ? "text-slate-500" : "text-gray-400"
                  }`}>
                    {section}
                  </p>
                )}
                {items.map(({ screen, icon: Icon, label }) => {
                  const isActive = currentScreen?.id === screen.id;
                  return (
                    <button
                      key={screen.id}
                      onClick={() => handleSidebarClick(screen.id)}
                      className={`flex w-full items-center gap-2.5 px-3 py-2 text-sm transition-colors ${
                        collapsed ? "justify-center" : ""
                      } ${
                        isActive
                          ? dark
                            ? "bg-slate-700/60 text-white"
                            : "bg-blue-50 text-blue-700"
                          : dark
                          ? "text-slate-400 hover:bg-slate-700/40 hover:text-white"
                          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                      }`}
                    >
                      <Icon
                        className="size-4 shrink-0"
                        style={isActive ? { color: primaryColor } : undefined}
                      />
                      {!collapsed && (
                        <span className="truncate">{label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {/* Back breadcrumb (when navigating deeper) */}
          {navigationHistory.length > 0 && (
            <div className={`shrink-0 flex items-center gap-2 px-4 py-2 border-b ${dark ? "border-slate-700" : "border-gray-100"}`}>
              <button
                onClick={handleBack}
                className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                <ChevronLeft className="size-3" />
                Back
              </button>
              <span className={`ml-auto text-[10px] ${dark ? "text-slate-500" : "text-gray-400"}`}>
                {screenIndex + 1} of {visibleScreens.length}
              </span>
            </div>
          )}

          <div className="flex-1 overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={currentScreen?.id || "empty"}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="h-full"
              >
                {ScreenComponent ? (
                  <ScreenComponent
                    {...(currentScreen?.props as Record<string, unknown>)}
                    primaryColor={primaryColor}
                    variant="desktop"
                    onNavigate={handleNavigate}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-gray-400">
                    Select a screen from the sidebar
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}
