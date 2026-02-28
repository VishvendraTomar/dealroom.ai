"use client";

import {
  Send,
  CreditCard,
  TrendingUp,
  MoreHorizontal,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
} from "lucide-react";

interface AccountOverviewScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const QUICK_ACTIONS = [
  { label: "Send", icon: Send },
  { label: "Pay", icon: CreditCard },
  { label: "Invest", icon: TrendingUp },
  { label: "More", icon: MoreHorizontal },
];

const TRANSACTIONS = [
  { name: "Swiggy - Food", category: "Food & Dining", amount: -450, icon: "🍔" },
  { name: "Salary Credit", category: "Income", amount: 85000, icon: "🏢" },
  { name: "Netflix", category: "Entertainment", amount: -649, icon: "🎬" },
  { name: "Amazon", category: "Shopping", amount: -2499, icon: "📦" },
  { name: "UPI - Priya Sharma", category: "Transfer", amount: -1200, icon: "👤" },
];

export function AccountOverviewScreen({
  title = "Account Overview",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: AccountOverviewScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Balance Card */}
      <div
        className="mt-3 rounded-2xl p-4 text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="flex items-center gap-2">
          <Wallet className="size-4 opacity-80" />
          <span className="text-xs opacity-80">HDFC Savings ****4521</span>
        </div>
        <p className="mt-3 text-2xl font-bold">₹4,25,680.50</p>
        <p className="mt-1 text-xs opacity-70">Available Balance</p>
      </div>

      {/* Quick Actions */}
      <div
        className={`mt-4 grid gap-3 ${desktop ? "grid-cols-6" : "grid-cols-4"}`}
      >
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.label}
            className="flex flex-col items-center gap-1.5"
          >
            <div
              className="flex size-11 items-center justify-center rounded-full"
              style={{ backgroundColor: `${primaryColor}15` }}
            >
              <action.icon
                className="size-5"
                style={{ color: primaryColor }}
              />
            </div>
            <span className="text-[10px] font-medium text-gray-600">
              {action.label}
            </span>
          </button>
        ))}
      </div>

      {/* Recent Transactions */}
      <div className="mt-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-900">
            Recent Transactions
          </p>
          <button
            className="text-xs font-medium"
            style={{ color: primaryColor }}
          >
            View All
          </button>
        </div>
        <div className="mt-2 space-y-1">
          {TRANSACTIONS.map((tx) => (
            <div
              key={tx.name}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-gray-50"
            >
              <div className="flex size-9 items-center justify-center rounded-full bg-gray-100 text-sm">
                {tx.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {tx.name}
                </p>
                <p className="text-[10px] text-gray-400">{tx.category}</p>
              </div>
              <div className="flex items-center gap-1">
                {tx.amount > 0 ? (
                  <ArrowDownLeft className="size-3 text-green-500" />
                ) : (
                  <ArrowUpRight className="size-3 text-red-500" />
                )}
                <span
                  className={`text-sm font-semibold ${tx.amount > 0 ? "text-green-600" : "text-red-500"}`}
                >
                  {tx.amount > 0 ? "+" : "-"}₹
                  {Math.abs(tx.amount).toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
