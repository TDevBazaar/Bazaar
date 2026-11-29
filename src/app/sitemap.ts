import type { MetadataRoute } from "next";
import { services } from "@/data/services";
import { siteConfig } from "@/data/site";
import {
  STORE_KEY,
  getPowergyApiServerBase,
  type ApiPage,
  type ApiProduct,
} from "@/lib/store/powergy-api";
import {
  fetchPublicSellersDirectoryServer,
  fetchStoreCategoriesServer,
} from "@/lib/store/powergy-server";

export const revalidate = 3600;

const MAX_PRODUCT_PAGES = 10;
const STATIC_LANDING_LASTMOD = new Date("2026-11-29T00:00:00.000Z");

function safeDate(
  raw?: string | null,
  fallback: Date = STATIC_LANDING_LASTMOD
): Date {
  if (!raw) return fallback;
  const parsed = new Date(raw);
  return Number.isFinite(parsed.getTime()) ? parsed : fallback;
}

function dedupeEntries(
  entries: MetadataRoute.Sitemap
): MetadataRoute.Sitemap {
  const seen = new Set<string>();
  const unique: MetadataRoute.Sitemap = [];
  for (const entry of entries) {
    if (!entry.url || seen.has(entry.url)) continue;
    seen.add(entry.url);
    unique.push(entry);
  }
  return unique;
}

async function fetchActiveProductEntries(): Promise<{
  entries: MetadataRoute.Sitemap;
  latestDate: Date;
}> {
  const apiBase = getPowergyApiServerBase();
  const entries: MetadataRoute.Sitemap = [];
  let latestDate = STATIC_LANDING_LASTMOD;

  try {
    for (let page = 1; page <= MAX_PRODUCT_PAGES; page += 1) {
      const params = new URLSearchParams({
        store: STORE_KEY,
        page: String(page),
        pageSize: "100",
        sort: "recientes",
      });
      const res = await fetch(`${apiBase}/api/products?${params.toString()}`, {
        headers: { Accept: "application/json" },
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) break;
      const data = (await res.json()) as ApiPage<ApiProduct>;
      for (const item of data.items) {
        const slugOrId = (item?.slug || item?.id || "").trim();
        if (!slugOrId || item.isActive === false) continue;
        const lastMod = safeDate(
          item.bumped_at ?? item.updatedAt ?? item.createdAt,
          STATIC_LANDING_LASTMOD
        );
        if (lastMod.getTime() > latestDate.getTime()) {
          latestDate = lastMod;
        }
        entries.push({
          url: `${siteConfig.siteUrl}/tienda/${encodeURIComponent(slugOrId)}`,
          lastModified: lastMod,
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
      if (page >= data.totalPages || data.items.length === 0) break;
    }
  } catch {
    /* Respaldo silencioso: nunca devolver 500 en sitemap.xml si el API no responde */
  }

  return { entries, latestDate };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, productResult, sellers] = await Promise.all([
    fetchStoreCategoriesServer(3600),
    fetchActiveProductEntries(),
    fetchPublicSellersDirectoryServer(3600),
  ]);

  const { entries: productRoutes, latestDate } = productResult;

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteConfig.siteUrl,
      lastModified: STATIC_LANDING_LASTMOD,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteConfig.siteUrl}/servicios`,
      lastModified: STATIC_LANDING_LASTMOD,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${siteConfig.siteUrl}/tienda`,
      lastModified: latestDate,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${siteConfig.siteUrl}/consulta`,
      lastModified: STATIC_LANDING_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${siteConfig.siteUrl}/privacidad`,
      lastModified: STATIC_LANDING_LASTMOD,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${siteConfig.siteUrl}/terminos`,
      lastModified: STATIC_LANDING_LASTMOD,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const serviceRoutes: MetadataRoute.Sitemap = services
    .filter((service) => Boolean(service.slug?.trim()))
    .map((service) => ({
      url: `${siteConfig.siteUrl}/servicios/${encodeURIComponent(service.slug.trim())}`,
      lastModified: STATIC_LANDING_LASTMOD,
      changeFrequency: "monthly",
      priority: 0.9,
    }));

  const categoryRoutes: MetadataRoute.Sitemap = categories
    .filter((cat) => cat.isActive && Boolean(cat.slug?.trim()))
    .map((cat) => ({
      url: `${siteConfig.siteUrl}/tienda/categoria/${encodeURIComponent(cat.slug.trim())}`,
      lastModified: latestDate,
      changeFrequency: "daily",
      priority: 0.85,
    }));

  const sellerRoutes: MetadataRoute.Sitemap = sellers
    .filter(
      (seller) =>
        Boolean(seller.handle?.trim()) && (seller.activeProductCount ?? 0) > 0
    )
    .map((seller) => ({
      url: `${siteConfig.siteUrl}/tienda/vendedor/${encodeURIComponent(seller.handle.trim())}`,
      lastModified: safeDate(seller.lastActivityAt, latestDate),
      changeFrequency: "daily",
      priority: 0.8,
    }));

  return dedupeEntries([
    ...staticRoutes,
    ...serviceRoutes,
    ...categoryRoutes,
    ...sellerRoutes,
    ...productRoutes,
  ]);
}
