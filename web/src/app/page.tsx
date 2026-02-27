import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-950 text-white">
      <h1 className="text-5xl font-bold tracking-tight">dealroom.ai</h1>
      <p className="mt-4 text-lg text-gray-400">
        AI-powered presales automation platform
      </p>
      <Link
        href="/upload"
        className="mt-8 rounded-full bg-white px-8 py-3 font-semibold text-gray-950 transition-colors hover:bg-gray-200"
      >
        Get Started
      </Link>
    </div>
  );
}
