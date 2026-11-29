import { cache } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";
import { siteConfig } from "@/data/site";
import { buildBreadcrumbJsonLd, buildProductJsonLd } from "@/lib/seo";
import { formatPriceLabel } from "@/lib/store/format";
import { getRequestOrigin } from "@/lib/store/order-preview-server";
import { fetchProductServerSide } from "@/lib/store/powergy-api";
import { buildSharePreviewImagePath } from "@/lib/store/share";

export const dynamic = "force-dynamic";

const getProduct = cache((slug: string) => fetchProductServerSide(slug));

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const cleanSlug = safeDecode(slug);
  const [product, hdrs] = await Promise.all([
    getProduct(cleanSlug),
    headers(),
  ]);
  const origin = getRequestOrigin(hdrs) || siteConfig.siteUrl;

  if (!product) {
    return {
      title: "Producto no encontrado | Tienda",
      description: `Ficha de producto en ${siteConfig.name} Tienda de tecnología en La Habana, Cuba.`,
      robots: { index: false, follow: true },
    };
  }

  const priceText = formatPriceLabel(product.price);
  const description =
    product.description?.replace(/\s+/g, " ").trim().slice(0, 155) ||
    `${product.name} (${priceText}) disponible en ${siteConfig.name} Tienda de tecnología en La Habana, Cuba. Consulta disponibilidad y confirma por WhatsApp.`;
  const canonicalPath = `/tienda/${encodeURIComponent(product.slug)}`;
  const ogImageUrl = `${origin}${buildSharePreviewImagePath({
    product: product.slug || product.id,
  })}`;

  return {
    title: `${product.name} · ${product.categoryName}`,
    description,
    keywords: [
      product.name,
      `${product.name} Cuba`,
      `${product.name} La Habana`,
      product.categoryName,
      ...(product.brand ? [`${product.brand} Cuba`, `${product.brand} La Habana`] : []),
      ...(product.model ? [product.model] : []),
      `${product.categoryName} Cuba`,
      `${product.categoryName} La Habana`,
      `${siteConfig.name} tienda`,
    ],
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      siteName: `${siteConfig.name} Tienda`,
      title: `${product.name} · ${priceText}`,
      description,
      url: `${origin}${canonicalPath}`,
      images: [
        {
          url: ogImageUrl,
          width: 800,
          height: 420,
          type: "image/jpeg",
          alt: `${product.name} · ${priceText}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} · ${priceText}`,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const cleanSlug = safeDecode(slug);
  const initialProduct = await getProduct(cleanSlug);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Inicio", href: "/" },
    { name: "Tienda", href: "/tienda" },
    ...(initialProduct
      ? [
          {
            name: initialProduct.categoryName,
            href: `/tienda/categoria/${encodeURIComponent(initialProduct.category)}`,
          },
          {
            name: initialProduct.name,
            href: `/tienda/${encodeURIComponent(initialProduct.slug)}`,
          },
        ]
      : []),
  ]);

  const productJsonLd = initialProduct
    ? buildProductJsonLd(initialProduct)
    : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
        />
      )}
      <ProductDetailClient
        slugOrId={cleanSlug}
        initialProduct={initialProduct}
      />
    </>
  );
}
