import { STORES, storeHref } from "@/lib/data";
import { fetchPublicStores } from "@/lib/public-menu";
import { isDemoMode } from "@/lib/demo";
import LocalMap from "./local-map";
export const dynamic = "force-dynamic";
export default async function MapPage() {
  if (isDemoMode())
    return (
      <LocalMap
        places={STORES.map((s, i) => ({
          slug: s.slug,
          name: s.name,
          category: s.cat,
          address: s.address,
          href: storeHref(s),
          featured: s.featured,
          coords: [27.823 + (i % 5) * 0.002, 52.315 + (i % 7) * 0.002],
        }))}
      />
    );
  const stores = await fetchPublicStores();
  if (!stores)
    return (
      <div className="city-width compare">
        اتصال به فهرست کسب‌وکارها برقرار نشد. <a href="/map">تلاش مجدد</a>
      </div>
    );
  return (
    <LocalMap
      places={stores.flatMap((s) =>
        s.coordinates
          ? [
              {
                slug: s.menu_slug,
                name: s.name,
                coords: s.coordinates,
                category: s.category,
                address: s.public_address,
                featured: s.featured,
              },
            ]
          : [],
      )}
    />
  );
}
