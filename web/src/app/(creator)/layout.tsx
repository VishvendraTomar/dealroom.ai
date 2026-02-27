import Link from "next/link";

export default function CreatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <nav className="flex h-12 shrink-0 items-center border-b border-slate-800 bg-[#0f172a] px-5">
        <Link
          href="/"
          className="text-sm font-bold tracking-tight text-white hover:text-slate-300 transition-colors"
        >
          dealroom.ai
        </Link>
      </nav>
      <div className="flex-1">{children}</div>
    </div>
  );
}
