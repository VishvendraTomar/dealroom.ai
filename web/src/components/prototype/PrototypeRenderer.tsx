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
  ChevronLeft,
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
import { OTPScreen } from "./templates/OTPScreen";
import { ForgotPasswordScreen } from "./templates/ForgotPasswordScreen";
import { CalendarScreen } from "./templates/CalendarScreen";
import { AppointmentListScreen } from "./templates/AppointmentListScreen";
import { OrderTrackingScreen } from "./templates/OrderTrackingScreen";
import { TableViewScreen } from "./templates/TableViewScreen";
import { FileUploadScreen } from "./templates/FileUploadScreen";
import { ReportScreen } from "./templates/ReportScreen";
// Phase 4: Education templates
import { CourseListScreen } from "./templates/CourseListScreen";
import { LessonPlayerScreen } from "./templates/LessonPlayerScreen";
import { QuizScreen } from "./templates/QuizScreen";
import { StudentDashboardScreen } from "./templates/StudentDashboardScreen";
import { ClassroomScreen } from "./templates/ClassroomScreen";
// Phase 4: Real Estate templates
import { PropertyListScreen } from "./templates/PropertyListScreen";
import { PropertyDetailScreen } from "./templates/PropertyDetailScreen";
import { VirtualTourScreen } from "./templates/VirtualTourScreen";
// Banking & Fintech templates
import { AccountOverviewScreen } from "./templates/AccountOverviewScreen";
import { TransactionHistoryScreen } from "./templates/TransactionHistoryScreen";
import { FundTransferScreen } from "./templates/FundTransferScreen";
import { CardManagementScreen } from "./templates/CardManagementScreen";
import { KYCVerificationScreen } from "./templates/KYCVerificationScreen";
import { LoanApplicationScreen } from "./templates/LoanApplicationScreen";
import { InvestmentDashboardScreen } from "./templates/InvestmentDashboardScreen";
import { BillPaymentScreen } from "./templates/BillPaymentScreen";
// Insurance templates
import { PolicyListScreen } from "./templates/PolicyListScreen";
import { ClaimSubmissionScreen } from "./templates/ClaimSubmissionScreen";
import { PolicyDetailScreen } from "./templates/PolicyDetailScreen";
// E-Commerce (extended) templates
import { ProductGridScreen } from "./templates/ProductGridScreen";
import { OrderHistoryScreen } from "./templates/OrderHistoryScreen";
import { SellerDashboardScreen } from "./templates/SellerDashboardScreen";
import { ReviewScreen } from "./templates/ReviewScreen";
// Logistics & Delivery templates
import { DeliveryTrackingScreen } from "./templates/DeliveryTrackingScreen";
import { DriverDashboardScreen } from "./templates/DriverDashboardScreen";
import { WarehouseScreen } from "./templates/WarehouseScreen";
// Food & Restaurant templates
import { MenuScreen } from "./templates/MenuScreen";
import { OrderStatusScreen } from "./templates/OrderStatusScreen";
import { RestaurantListScreen } from "./templates/RestaurantListScreen";
import { TableReservationScreen } from "./templates/TableReservationScreen";
// Travel & Hospitality templates
import { FlightSearchScreen } from "./templates/FlightSearchScreen";
import { HotelListScreen } from "./templates/HotelListScreen";
import { BookingSummaryScreen } from "./templates/BookingSummaryScreen";
import { ItineraryScreen } from "./templates/ItineraryScreen";
// HR & Workforce templates
import { EmployeeDirectoryScreen } from "./templates/EmployeeDirectoryScreen";
import { LeaveRequestScreen } from "./templates/LeaveRequestScreen";
import { TimesheetScreen } from "./templates/TimesheetScreen";
import { PayslipScreen } from "./templates/PayslipScreen";
// Social & Community templates
import { FeedScreen } from "./templates/FeedScreen";
import { StoryViewScreen } from "./templates/StoryViewScreen";
import { GroupListScreen } from "./templates/GroupListScreen";
import { EventScreen } from "./templates/EventScreen";
// Phase 5: IoT & Smart Home templates
import { DeviceGridScreen } from "./templates/DeviceGridScreen";
import { DeviceControlScreen } from "./templates/DeviceControlScreen";
import { AlertsScreen } from "./templates/AlertsScreen";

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
  projectName?: string;
  clientName?: string;
  industry?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type TemplateComponent = React.FC<{
  title?: string;
  primaryColor?: string;
  items?: any[];
  variant?: "mobile" | "desktop";
  // Domain-specific context (passed from backend)
  projectName?: string;
  clientName?: string;
  industry?: string;
  appName?: string;
  appType?: string;
  customData?: Record<string, any>;
  // Navigation callback — templates call this with a target template name
  onNavigate?: (target: string) => void;
  [key: string]: any;
}>;

// ─── Template registry (all 75) ─────────────────────────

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
  // Phase 2: Domain templates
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
  // Phase 3: Multi-app templates
  otp_screen: OTPScreen,
  forgot_password_screen: ForgotPasswordScreen,
  calendar_screen: CalendarScreen,
  appointment_list_screen: AppointmentListScreen,
  order_tracking_screen: OrderTrackingScreen,
  table_view_screen: TableViewScreen,
  file_upload_screen: FileUploadScreen,
  report_screen: ReportScreen,
  // Phase 4: Education templates
  course_list_screen: CourseListScreen,
  lesson_player_screen: LessonPlayerScreen,
  quiz_screen: QuizScreen,
  student_dashboard_screen: StudentDashboardScreen,
  classroom_screen: ClassroomScreen,
  // Phase 4: Real Estate templates
  property_list_screen: PropertyListScreen,
  property_detail_screen: PropertyDetailScreen,
  virtual_tour_screen: VirtualTourScreen,
  // Banking & Fintech
  account_overview_screen: AccountOverviewScreen,
  transaction_history_screen: TransactionHistoryScreen,
  fund_transfer_screen: FundTransferScreen,
  card_management_screen: CardManagementScreen,
  kyc_verification_screen: KYCVerificationScreen,
  loan_application_screen: LoanApplicationScreen,
  investment_dashboard_screen: InvestmentDashboardScreen,
  bill_payment_screen: BillPaymentScreen,
  // Insurance
  policy_list_screen: PolicyListScreen,
  claim_submission_screen: ClaimSubmissionScreen,
  policy_detail_screen: PolicyDetailScreen,
  // E-Commerce (extended)
  product_grid_screen: ProductGridScreen,
  order_history_screen: OrderHistoryScreen,
  seller_dashboard_screen: SellerDashboardScreen,
  review_screen: ReviewScreen,
  // Logistics & Delivery
  delivery_tracking_screen: DeliveryTrackingScreen,
  driver_dashboard_screen: DriverDashboardScreen,
  warehouse_screen: WarehouseScreen,
  // Food & Restaurant
  menu_screen: MenuScreen,
  order_status_screen: OrderStatusScreen,
  restaurant_list_screen: RestaurantListScreen,
  table_reservation_screen: TableReservationScreen,
  // Travel & Hospitality
  flight_search_screen: FlightSearchScreen,
  hotel_list_screen: HotelListScreen,
  booking_summary_screen: BookingSummaryScreen,
  itinerary_screen: ItineraryScreen,
  // HR & Workforce
  employee_directory_screen: EmployeeDirectoryScreen,
  leave_request_screen: LeaveRequestScreen,
  timesheet_screen: TimesheetScreen,
  payslip_screen: PayslipScreen,
  // Social & Community
  feed_screen: FeedScreen,
  story_view_screen: StoryViewScreen,
  group_list_screen: GroupListScreen,
  event_screen: EventScreen,
  // Phase 5: IoT & Smart Home templates
  device_grid_screen: DeviceGridScreen,
  device_control_screen: DeviceControlScreen,
  alerts_screen: AlertsScreen,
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
  // Phase 3: New template nav entries
  otp_screen:                { tab: "profile",   label: "Profile",    icon: Smartphone,    priority: 8 },
  forgot_password_screen:    { tab: "profile",   label: "Profile",    icon: KeyRound,      priority: 8 },
  calendar_screen:           { tab: "book",      label: "Calendar",   icon: CalendarDays,  priority: 4 },
  appointment_list_screen:   { tab: "book",      label: "Appts",      icon: CalendarDays,  priority: 4 },
  order_tracking_screen:     { tab: "cart",      label: "Orders",     icon: Package,       priority: 4 },
  table_view_screen:         { tab: "home",      label: "Manage",     icon: Table2,        priority: 2 },
  file_upload_screen:        { tab: "forms",     label: "Upload",     icon: Upload,        priority: 6 },
  report_screen:             { tab: "stats",     label: "Reports",    icon: FileText,      priority: 6 },
  // Phase 4: Education templates
  course_list_screen:        { tab: "home",      label: "Courses",    icon: BookOpen,      priority: 2 },
  lesson_player_screen:      { tab: "search",    label: "Lesson",     icon: Play,          priority: 3 },
  quiz_screen:               { tab: "search",    label: "Quiz",       icon: GraduationCap, priority: 4 },
  student_dashboard_screen:  { tab: "home",      label: "Home",       icon: Home,          priority: 1 },
  classroom_screen:          { tab: "call",      label: "Class",      icon: Video,         priority: 5 },
  // Phase 4: Real Estate templates
  property_list_screen:      { tab: "search",    label: "Properties", icon: Building2,     priority: 2 },
  property_detail_screen:    { tab: "search",    label: "Details",    icon: Building2,     priority: 3 },
  virtual_tour_screen:       { tab: "explore",   label: "Tour",       icon: Eye,           priority: 3 },
  // Banking & Fintech
  account_overview_screen:     { tab: "home",      label: "Account",    icon: Wallet,        priority: 1 },
  transaction_history_screen:  { tab: "search",    label: "History",    icon: Clock,         priority: 2 },
  fund_transfer_screen:        { tab: "pay",       label: "Transfer",   icon: ArrowLeftRight, priority: 3 },
  card_management_screen:      { tab: "pay",       label: "Cards",      icon: CreditCard,    priority: 4 },
  kyc_verification_screen:     { tab: "profile",   label: "KYC",        icon: Shield,        priority: 7 },
  loan_application_screen:     { tab: "forms",     label: "Loans",      icon: FileText,      priority: 5 },
  investment_dashboard_screen: { tab: "stats",     label: "Invest",     icon: BarChart3,     priority: 3 },
  bill_payment_screen:         { tab: "pay",       label: "Bills",      icon: CreditCard,    priority: 5 },
  // Insurance
  policy_list_screen:          { tab: "home",      label: "Policies",   icon: Shield,        priority: 1 },
  claim_submission_screen:     { tab: "forms",     label: "Claims",     icon: ClipboardList, priority: 4 },
  policy_detail_screen:        { tab: "search",    label: "Details",    icon: Shield,        priority: 3 },
  // E-Commerce (extended)
  product_grid_screen:         { tab: "shop",      label: "Shop",       icon: ShoppingBag,   priority: 2 },
  order_history_screen:        { tab: "cart",      label: "Orders",     icon: Package,       priority: 4 },
  seller_dashboard_screen:     { tab: "home",      label: "Dashboard",  icon: Home,          priority: 1 },
  review_screen:               { tab: "search",    label: "Reviews",    icon: Star,          priority: 6 },
  // Logistics & Delivery
  delivery_tracking_screen:    { tab: "explore",   label: "Track",      icon: Map,           priority: 2 },
  driver_dashboard_screen:     { tab: "home",      label: "Dashboard",  icon: Truck,         priority: 1 },
  warehouse_screen:            { tab: "home",      label: "Warehouse",  icon: Package,       priority: 2 },
  // Food & Restaurant
  menu_screen:                 { tab: "home",      label: "Menu",       icon: UtensilsCrossed, priority: 1 },
  order_status_screen:         { tab: "cart",      label: "Status",     icon: Clock,         priority: 3 },
  restaurant_list_screen:      { tab: "search",    label: "Restaurants", icon: Search,       priority: 2 },
  table_reservation_screen:    { tab: "book",      label: "Reserve",    icon: CalendarDays,  priority: 4 },
  // Travel & Hospitality
  flight_search_screen:        { tab: "search",    label: "Flights",    icon: Plane,         priority: 2 },
  hotel_list_screen:           { tab: "search",    label: "Hotels",     icon: Bed,           priority: 3 },
  booking_summary_screen:      { tab: "cart",      label: "Booking",    icon: ClipboardList, priority: 4 },
  itinerary_screen:            { tab: "explore",   label: "Trip",       icon: Map,           priority: 3 },
  // HR & Workforce
  employee_directory_screen:   { tab: "search",    label: "People",     icon: Users,         priority: 2 },
  leave_request_screen:        { tab: "forms",     label: "Leave",      icon: CalendarDays,  priority: 4 },
  timesheet_screen:            { tab: "forms",     label: "Time",       icon: Clock,         priority: 5 },
  payslip_screen:              { tab: "profile",   label: "Payslip",    icon: Briefcase,     priority: 6 },
  // Social & Community
  feed_screen:               { tab: "home",      label: "Feed",       icon: Heart,         priority: 1 },
  story_view_screen:         { tab: "home",      label: "Stories",    icon: Eye,           priority: 2 },
  group_list_screen:         { tab: "search",    label: "Groups",     icon: Users,         priority: 3 },
  event_screen:              { tab: "explore",   label: "Events",     icon: CalendarDays,  priority: 4 },
  // Phase 5: IoT & Smart Home templates
  device_grid_screen:        { tab: "home",      label: "Devices",    icon: Wifi,          priority: 1 },
  device_control_screen:     { tab: "home",      label: "Control",    icon: Thermometer,   priority: 2 },
  alerts_screen:             { tab: "alerts",    label: "Alerts",     icon: AlertTriangle, priority: 5 },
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

const BACK_TOKEN = "__back__";

export function PrototypeRenderer({
  config,
  enabledFeatureIds,
  variant = "mobile",
  onFirstInteraction,
}: {
  config?: PrototypeConfig;
  enabledFeatureIds?: Set<string>;
  variant?: "mobile" | "desktop";
  onFirstInteraction?: () => void;
}) {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const [activeTab, setActiveTab] = useState("home");
  const [direction, setDirection] = useState(0);
  // Navigation state
  const [currentScreenId, setCurrentScreenId] = useState<string | null>(null);
  const [navigationHistory, setNavigationHistory] = useState<string[]>([]);
  const [hasInteracted, setHasInteracted] = useState(false);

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

    // Deduplicate by screen id — backend can produce duplicates when
    // multiple features map to the same screen template
    const seen = new Set<string>();
    return screens.filter((s) => {
      if (seen.has(s.id)) return false;
      seen.add(s.id);
      return true;
    });
  }, [config, enabledFeatureIds]);

  // Dynamic tabs from visible screens
  const visibleTabs = useMemo(
    () => buildDynamicTabs(visibleScreens),
    [visibleScreens],
  );

  // ─── Navigation helpers ──────────────────────────────
  const resolveScreen = (templateOrId: string) =>
    visibleScreens.find((s) => s.template === templateOrId || s.id === templateOrId);

  const handleBack = () => {
    if (navigationHistory.length === 0) return;
    const prev = navigationHistory[navigationHistory.length - 1];
    setNavigationHistory((h) => h.slice(0, -1));
    setDirection(-1);
    setCurrentScreenId(prev);
    // Sync active tab
    const prevScreen = visibleScreens.find((s) => s.id === prev);
    if (prevScreen) {
      const nav = TEMPLATE_NAV[prevScreen.template];
      if (nav) setActiveTab(nav.tab);
    }
  };

  const handleNavigate = (target: string) => {
    // Special back token
    if (target === BACK_TOKEN) {
      handleBack();
      return;
    }
    const targetScreen = resolveScreen(target);
    if (!targetScreen) return;
    if (!hasInteracted) {
      setHasInteracted(true);
      onFirstInteraction?.();
    }
    const currentId = currentScreenId || visibleScreens[0]?.id;
    if (currentId) {
      setNavigationHistory((prev) => [...prev, currentId]);
    }
    setDirection(1);
    setCurrentScreenId(targetScreen.id);
    // Sync active tab to match the target screen
    const nav = TEMPLATE_NAV[targetScreen.template];
    if (nav) setActiveTab(nav.tab);
  };

  // ─── Active screen resolution ────────────────────────
  const activeScreen = useMemo(() => {
    // If we have a specific screen selected via navigation
    if (currentScreenId) {
      const found = visibleScreens.find((s) => s.id === currentScreenId);
      if (found) return found;
    }
    // Fallback: find screen for active tab
    const tab = visibleTabs.find((t) => t.key === activeTab);
    if (!tab) return visibleScreens[0];
    return (
      visibleScreens.find((s) => tab.templates.includes(s.template)) ||
      visibleScreens[0]
    );
  }, [currentScreenId, activeTab, visibleScreens, visibleTabs]);

  // If active tab got removed (feature toggled off), reset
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
    // Tab click: navigate to first screen of that tab, clear history
    const tab = visibleTabs.find((t) => t.key === key);
    const screen = visibleScreens.find((s) => tab?.templates.includes(s.template));
    if (screen) {
      setCurrentScreenId(screen.id);
      setNavigationHistory([]);
    }
  };

  // Screen index for counter
  const screenIndex = activeScreen
    ? visibleScreens.findIndex((s) => s.id === activeScreen.id)
    : 0;

  // Render the screen template
  const ScreenComponent = activeScreen
    ? TEMPLATE_MAP[activeScreen.template]
    : null;

  return (
    <PhoneFrame>
      <div className={`flex h-full flex-col ${dark ? "proto-dark" : ""}`}>
        {/* Back button + screen counter (when navigating deeper) */}
        {navigationHistory.length > 0 && (
          <div className={`shrink-0 flex items-center gap-2 px-3 py-1.5 border-b ${dark ? "border-slate-700 bg-slate-900" : "border-gray-100 bg-white"}`}>
            <button
              onClick={handleBack}
              className={`flex items-center gap-0.5 text-xs font-medium ${dark ? "text-slate-300 hover:text-white" : "text-gray-500 hover:text-gray-800"}`}
            >
              <ChevronLeft className="size-4" />
              Back
            </button>
            <span className={`ml-auto text-[10px] ${dark ? "text-slate-500" : "text-gray-400"}`}>
              {screenIndex + 1} of {visibleScreens.length}
            </span>
          </div>
        )}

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
                  {...(activeScreen?.props as Record<string, unknown>)}
                  primaryColor={primaryColor}
                  variant={variant}
                  onNavigate={handleNavigate}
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
