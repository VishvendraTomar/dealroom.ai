"use client";

import {
  Search,
  Filter,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react";

interface TransactionHistoryScreenProps {
  title?: string;
  primaryColor?: string;
  items?: unknown[];
  variant?: "mobile" | "desktop";
}

const GROUPED_TRANSACTIONS = [
  {
    date: "Today",
    items: [
      { name: "Zomato", category: "Food & Dining", amount: -380, balance: "₹4,25,680", icon: "🍕" },
      { name: "PhonePe - Rahul", category: "UPI Transfer", amount: -2000, balance: "₹4,26,060", icon: "👤" },
    ],
  },
  {
    date: "Yesterday",
    items: [
      { name: "Interest Credit", category: "Bank Credit", amount: 342, balance: "₹4,28,060", icon: "🏦" },
      { name: "Electricity Bill", category: "Utilities", amount: -1850, balance: "₹4,27,718", icon: "⚡" },
    ],
  },
  {
    date: "Feb 25",
    items: [
      { name: "Flipkart", category: "Shopping", amount: -3299, balance: "₹4,29,568", icon: "🛒" },
      { name: "Uber", category: "Transport", amount: -245, balance: "₹4,32,867", icon: "🚗" },
    ],
  },
];

export function TransactionHistoryScreen({
  title = "Transactions",
  primaryColor = "#3b82f6",
  variant = "mobile",
}: TransactionHistoryScreenProps) {
  const desktop = variant === "desktop";
  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${desktop ? "px-8 pt-6 pb-4" : "px-5 pt-4 pb-2"}`}
    >
      <p className="text-lg font-bold text-gray-900">{title}</p>

      {/* Search + Filter */}
      <div className="mt-3 flex items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
          <Search className="size-4 text-gray-400" />
          <span className="text-xs text-gray-400">Search transactions...</span>
        </div>
        <button
          className="flex size-10 items-center justify-center rounded-xl border border-gray-200"
        >
          <Filter className="size-4 text-gray-500" />
        </button>
      </div>

      {/* Filter chips */}
      <div className="mt-3 flex gap-2 overflow-x-auto">
        {["All", "Income", "Expense", "UPI", "Cards"].map((chip, i) => (
          <button
            key={chip}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[10px] font-medium ${
              i === 0
                ? "text-white"
                : "border border-gray-200 text-gray-500"
            }`}
            style={i === 0 ? { backgroundColor: primaryColor } : undefined}
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Grouped Transactions */}
      <div className="mt-4 space-y-4">
        {GROUPED_TRANSACTIONS.map((group) => (
          <div key={group.date}>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
              {group.date}
            </p>
            <div className="mt-1.5 space-y-0.5">
              {group.items.map((tx) => (
                <div
                  key={tx.name + tx.amount}
                  className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-gray-50"
                >
                  <div className="flex size-9 items-center justify-center rounded-full bg-gray-100 text-sm">
                    {tx.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {tx.name}
                    </p>
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-full px-1.5 py-0.5 text-[9px] font-medium"
                        style={{
                          backgroundColor: `${primaryColor}12`,
                          color: primaryColor,
                        }}
                      >
                        {tx.category}
                      </span>
                      <span className="text-[9px] text-gray-300">
                        Bal: {tx.balance}
                      </span>
                    </div>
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
        ))}
      </div>
    </div>
  );
}
