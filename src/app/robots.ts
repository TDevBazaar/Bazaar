import type { MetadataRoute } from "next";
import { siteConfig } from "@/data/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: [
          "WhatsApp",
          "facebookexternalhit",
          "Facebot",
          "Twitterbot",
          "TelegramBot",
        ],
        allow: "/",
      },
      {
        userAgent: "*",
        allow: ["/", "/api/share-preview", "/api/order-preview/"],
        disallow: [
          "/api/",
          "/auth/",
          "/tienda/admin",
          "/tienda/carrito",
          "/tienda/checkout",
          "/tienda/favoritos",
        ],
      },
    ],
    sitemap: `${siteConfig.siteUrl}/sitemap.xml`,
  };
}
