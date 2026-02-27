import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function CreatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <nav className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a] px-5 transition-colors">
        <Link
          href="/"
          className="text-sm font-bold tracking-tight text-slate-900 dark:text-white hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
        >
          dealroom.ai
        </Link>
        <ThemeToggle />
      </nav>
      <div className="flex-1">{children}</div>
    </div>
  );
}
