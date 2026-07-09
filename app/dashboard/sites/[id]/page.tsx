import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getOwnedSite } from "@/lib/authz";
import Studio from "@/components/studio/Studio";

export default async function SitePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const site = await getOwnedSite(id);
  if (!site) notFound();

  const [products, orders, edits] = await Promise.all([
    db.product.findMany({ where: { siteId: id }, orderBy: { createdAt: "asc" } }),
    db.order.findMany({ where: { siteId: id }, orderBy: { createdAt: "desc" } }),
    db.editLog.findMany({
      where: { siteId: id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return (
    <Studio
      site={JSON.parse(JSON.stringify(site))}
      initialProducts={JSON.parse(JSON.stringify(products))}
      initialOrders={JSON.parse(JSON.stringify(orders))}
      initialEdits={JSON.parse(JSON.stringify(edits))}
    />
  );
}
