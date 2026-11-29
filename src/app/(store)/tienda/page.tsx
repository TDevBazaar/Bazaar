import { Suspense } from "react";
import type { Metadata } from "next";
import { StoreCatalogClient } from "@/components/store/StoreCatalogClient";
import { siteConfig } from "@/data/site";
import { buildBreadcrumbJsonLd, buildStoreCollectionJsonLd } from "@/lib/seo";
import {
  fetchCatalogMetaServer,
  fetchStoreCategoriesServer,
  fetchStoreProductsServer,
} from "@/lib/store/powergy-server";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Tienda de Tecnología, Equipos y Repuestos en La Habana, Cuba",
  description:
    "Catálogo online de tecnología en La Habana y toda Cuba con Deve: laptops, celulares, componentes PC, accesorios y repuestos con garantía. Arma tu carrito y confirma por WhatsApp.",
  keywords: [
    "tienda de tecnología Cuba",
    "tienda de tecnología La Habana",
    "comprar tecnología en Cuba",
    "comprar laptops en La Habana",
    "celulares y accesorios Cuba",
    "componentes y repuestos PC La Habana",
    "electrónica online Cuba WhatsApp",
    "marketplace tecnología Cuba",
    "Deve tienda online",
  ],
  alternates: {
    canonical: "/tienda",
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    siteName: `${siteConfig.name} Tienda`,
    title: `Tienda de Tecnología y Repuestos en La Habana, Cuba | ${siteConfig.name}`,
    description:
      "Laptops, celulares, componentes PC, accesorios y repuestos de tecnología verificados en La Habana y toda Cuba.",
    url: `${siteConfig.siteUrl}/tienda`,
    images: [
      {
        url: `${siteConfig.siteUrl}/opengraph-image`,
        width: 1200,
        height: 630,
        type: "image/png",
        alt: `Tienda de Tecnología y Repuestos en La Habana, Cuba | ${siteConfig.name}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Tienda de Tecnología y Repuestos en La Habana, Cuba | ${siteConfig.name}`,
    description:
      "Laptops, celulares, componentes PC, accesorios y repuestos de tecnología verificados en La Habana y toda Cuba.",
    images: [`${siteConfig.siteUrl}/opengraph-image`],
  },
};

export default async function TiendaPage() {
  const [initialCategories, initialMeta] = await Promise.all([
    fetchStoreCategoriesServer(),
    fetchCatalogMetaServer(),
  ]);
  const initialPage = await fetchStoreProductsServer(
    { page: 1, pageSize: 12, sort: "recientes" },
    initialCategories
  );

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Inicio", href: "/" },
    { name: "Tienda", href: "/tienda" },
  ]);

  const collectionJsonLd = buildStoreCollectionJsonLd({
    name: `Tienda de Tecnología y Repuestos en Cuba | ${siteConfig.name}`,
    description:
      "Catálogo de equipos, accesorios y repuestos verificados por Deve en Cuba.",
    path: "/tienda",
    products: initialPage.items,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="h-52 animate-pulse rounded-3xl bg-zinc-100" />
          </div>
        }
      >
        <StoreCatalogClient
          initialCategories={initialCategories}
          initialProducts={initialPage.items}
          initialTotalItems={initialPage.totalItems}
          initialTotalPages={initialPage.totalPages}
          initialMeta={initialMeta}
        />
      </Suspense>
    </>
  );
}
