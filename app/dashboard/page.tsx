import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { parseJson } from "@/lib/types";
import type { Theme } from "@/lib/types";

export default async function Dashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const sites = await db.site.findMany({
    where: { ownerId: user.id },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { products: true, orders: true } } },
  });

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-gray-900">
            Your stores
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage every store from one place — perfect for agencies too.
          </p>
        </div>
      </div>

      {sites.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-300 bg-white p-16 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0b3d2e]/5 text-2xl">
            🏪
          </div>
          <h2 className="text-lg font-bold text-gray-900">
            No stores yet — let's fix that
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
            Describe your business or upload a design you love, and Kuza will
            build your store in minutes.
          </p>
          <Link
            href="/dashboard/new"
            className="mt-6 inline-block rounded-full bg-[#0b3d2e] px-6 py-3 font-semibold text-white transition hover:brightness-125"
          >
            Build my first store →
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {sites.map((site) => {
            const theme = parseJson<Theme | null>(site.theme, null);
            const colors = theme?.colors;
            return (
              <Link
                key={site.id}
                href={`/dashboard/sites/${site.id}`}
                className="group overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition hover:shadow-md"
              >
                <div
                  className="flex h-28 items-center justify-center px-6"
                  style={{ background: colors?.bg || "#e5e7eb" }}
                >
                  <span
                    className="truncate text-xl font-bold"
                    style={{
                      color: colors?.primary || "#111",
                      fontFamily: theme?.fonts.heading,
                    }}
                  >
                    {site.name}
                  </span>
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-gray-900">{site.name}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        site.status === "live"
                          ? "bg-green-100 text-green-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {site.status === "live" ? "● Live" : "Draft"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-400">/{site.slug}</p>
                  <div className="mt-3 flex gap-4 text-xs text-gray-500">
                    <span>{site._count.products} products</span>
                    <span>{site._count.orders} orders</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
