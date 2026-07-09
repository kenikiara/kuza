import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-[#f6f5f1]">
      <header className="border-b border-black/5 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 font-bold text-[#0b3d2e]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0b3d2e] text-sm font-black text-[#e8b64c]">
              K
            </span>
            Kuza
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard/new"
              className="rounded-full bg-[#0b3d2e] px-4 py-2 text-sm font-semibold text-white transition hover:brightness-125"
            >
              + New store
            </Link>
            <form action="/api/auth/logout" method="post">
              <button
                className="text-sm text-gray-500 hover:text-gray-900"
                title={user.email}
              >
                {user.name?.split(" ")[0] || "Account"} · Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
