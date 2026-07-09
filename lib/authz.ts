import { db } from "./db";
import { getCurrentUser } from "./session";

// Load a site only if the signed-in user owns it (multi-tenant boundary).
export async function getOwnedSite(siteId: string) {
  const user = await getCurrentUser();
  if (!user) return null;
  const site = await db.site.findUnique({ where: { id: siteId } });
  if (!site || site.ownerId !== user.id) return null;
  return site;
}
