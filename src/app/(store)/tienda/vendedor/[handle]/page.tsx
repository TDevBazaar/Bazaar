import { Suspense } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ArrowLeft, Store } from "lucide-react";
import { SellerProfileClient } from "@/components/store/SellerProfileClient";
import { siteConfig } from "@/data/site";
import {
  buildBreadcrumbJsonLd,
  buildSellerJsonLd,
  buildStoreCollectionJsonLd,
} from "@/lib/seo";
import { formatPriceLabel } from "@/lib/store/format";
import { getRequestOrigin } from "@/lib/store/order-preview-server";
import {
  fetchProductsByIdsServer,
  fetchPublicAffiliateShowcaseServer,
  fetchPublicSellerProfileServer,
  fetchStoreCategoriesServer,
  fetchStoreProductsServer,
} from "@/lib/store/powergy-server";
import { normalizeHandle } from "@/lib/store/referral";
import {
  buildSellerPublicationPath,
  buildSharePreviewImagePath,
  cleanPublicationTitle,
  parseSelectedProductIds,
} from "@/lib/store/share";

export const dynamic = "force-dynamic";

interface SellerPageProps {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{
    sel?: string | string[];
    productos?: string | string[];
    titulo?: string | string[];
    tab?: string | string[];
    aff?: string | string[];
  }>;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function firstParam(raw?: string | string[]): string {
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw)) return raw[0] ?? "";
  return "";
}

export async function generateMetadata({
  params,
  searchParams,
}: SellerPageProps): Promise<Metadata> {
  const [{ handle }, sp, hdrs] = await Promise.all([
    params,
    searchParams,
    headers(),
  ]);
  const origin = getRequestOrigin(hdrs) || siteConfig.siteUrl;
  const cleanHandle = safeDecode(handle).trim().replace(/^@+/, "");
  const selectedIds = parseSelectedProductIds(sp.sel ?? sp.productos);
  const customTitle = cleanPublicationTitle(sp.titulo);
  const tabParam = firstParam(sp.tab) === "afiliados" ? "afiliados" : "publicados";
  const affParam = normalizeHandle(firstParam(sp.aff));

  const isSelection = selectedIds.length > 0;
  const isAffiliateView = !isSelection && tabParam === "afiliados";

  const [seller, selectedProducts] = await Promise.all([
    fetchPublicSellerProfileServer(cleanHandle, 60),
    isSelection
      ? fetchProductsByIdsServer(selectedIds, [], 60)
      : Promise.resolve([]),
  ]);

  if (!seller && !isSelection) {
    return {
      title: `Vendedor @${cleanHandle} | ${siteConfig.name} Tienda`,
      robots: { index: false, follow: true },
    };
  }

  const resolvedHandle = seller?.handle || cleanHandle;
  const sellerDisplayName = seller?.displayName || `@${resolvedHandle}`;

  const sharePath = buildSellerPublicationPath(resolvedHandle, {
    productIds: isSelection ? selectedIds : undefined,
    title: isSelection ? customTitle : undefined,
    tab: isAffiliateView ? "afiliados" : "publicados",
    affiliateHandle: affParam,
  });

  const ogImageUrl = `${origin}${buildSharePreviewImagePath({
    handle: resolvedHandle,
    productIds: isSelection ? selectedIds : undefined,
    title: isSelection ? customTitle : undefined,
    tab: isAffiliateView ? "afiliados" : "publicados",
  })}`;

  let title = `${sellerDisplayName} (@${resolvedHandle}) · Tienda`;
  let description =
    seller?.bio?.replace(/\s+/g, " ").trim() ||
    `Explora los ${seller?.activeProductCount ?? 0} productos de ${sellerDisplayName} (@${resolvedHandle}) en ${siteConfig.name} Tienda. Compra directo o afíliate a sus productos disponibles.`;

  if (isSelection) {
    title = customTitle
      ? `${customTitle} · ${sellerDisplayName}`
      : `Selección de ${sellerDisplayName} (${selectedProducts.length || selectedIds.length} productos)`;
    description =
      selectedProducts.length > 0
        ? `${selectedProducts
            .slice(0, 4)
            .map((p) => `${p.name} (${formatPriceLabel(p.price)})`)
            .join(" · ")}${
            selectedProducts.length > 4
              ? ` y ${selectedProducts.length - 4} más`
              : ""
          }`
        : `Publicación seleccionada por ${sellerDisplayName} (@${resolvedHandle}) en ${siteConfig.name} Tienda.`;
  } else if (isAffiliateView) {
    title = `Recomendados de ${sellerDisplayName} (@${resolvedHandle}) · Tienda`;
    description = `Productos recomendados por ${sellerDisplayName} (@${resolvedHandle}) en ${siteConfig.name} Tienda.`;
  }

  const basePath = `/tienda/vendedor/${encodeURIComponent(resolvedHandle)}`;

  return {
    title,
    description,
    alternates: isSelection || isAffiliateView ? undefined : { canonical: basePath },
    robots:
      isSelection || isAffiliateView
        ? { index: false, follow: true }
        : undefined,
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      siteName: `${siteConfig.name} Tienda`,
      title,
      description,
      url: `${origin}${sharePath}`,
      images: [
        {
          url: ogImageUrl,
          width: 800,
          height: 420,
          type: "image/jpeg",
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function TiendaVendedorPage({
  params,
  searchParams,
}: SellerPageProps) {
  const [{ handle }, sp] = await Promise.all([params, searchParams]);
  const cleanHandle = safeDecode(handle).trim().replace(/^@+/, "");

  const [seller, categories] = await Promise.all([
    fetchPublicSellerProfileServer(cleanHandle),
    fetchStoreCategoriesServer(),
  ]);

  if (!seller) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-zinc-200 bg-white p-10 shadow-xs">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <Store className="h-7 w-7" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-zinc-950">
            Vendedor no encontrado
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            No encontramos ninguna tienda activa bajo el usuario{" "}
            <span className="font-mono font-semibold">@{cleanHandle}</span>.
          </p>
          <Link
            href="/tienda"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#6018F8] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#5010E8]"
          >
            <ArrowLeft className="h-4 w-4" />
            Explorar el catálogo
          </Link>
        </div>
      </div>
    );
  }

  const selectedIds = parseSelectedProductIds(sp.sel ?? sp.productos);
  const selectionTitle = cleanPublicationTitle(sp.titulo);
  const selectionAffiliateHandle = normalizeHandle(firstParam(sp.aff));

  const [productsPage, affiliateShowcase, selectedProducts] = await Promise.all([
    fetchStoreProductsServer(
      { ownerHandle: seller.handle, sort: "recientes", page: 1, pageSize: 60 },
      categories,
      60
    ),
    fetchPublicAffiliateShowcaseServer(seller.handle, categories, 60),
    selectedIds.length > 0
      ? fetchProductsByIdsServer(selectedIds, categories, 60)
      : Promise.resolve([]),
  ]);

  const canonicalPath = `/tienda/vendedor/${encodeURIComponent(seller.handle)}`;
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Inicio", href: "/" },
    { name: "Tienda", href: "/tienda" },
    { name: seller.displayName, href: canonicalPath },
  ]);

  const sellerJsonLd = buildSellerJsonLd(seller, canonicalPath);

  const collectionJsonLd = buildStoreCollectionJsonLd({
    name: `Productos de ${seller.displayName} | ${siteConfig.name} Tienda`,
    description:
      seller.bio?.trim() ||
      `Catálogo de ${seller.displayName} en ${siteConfig.name} Tienda.`,
    path: canonicalPath,
    products: selectedProducts.length > 0 ? selectedProducts : productsPage.items,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(sellerJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="h-48 animate-pulse rounded-3xl bg-zinc-100" />
          </div>
        }
      >
        <SellerProfileClient
          seller={seller}
          products={productsPage.items}
          affiliatedShowcase={affiliateShowcase?.products ?? []}
          selectedPublicationProducts={
            selectedIds.length > 0 ? selectedProducts : null
          }
          selectionTitle={selectionTitle}
          selectionAffiliateHandle={selectionAffiliateHandle}
        />
      </Suspense>
    </>
  );
}
