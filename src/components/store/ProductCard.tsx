"use client";

/* eslint-disable @next/next/no-img-element */
import dynamic from "next/dynamic";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Handshake,
  Heart,
  Share2,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { LazyImage } from "@/components/store/LazyImage";
import { useShopStore } from "@/lib/store/cart-store";
import { useCatalogStore } from "@/lib/store/catalog";
import { formatPrice, formatPriceLabel } from "@/lib/store/format";
import { formatCommissionText } from "@/lib/store/powergy-api";
import {
  buildProductShareMessage,
  buildProductShareUrl,
  buildSharePreviewImagePath,
} from "@/lib/store/share";
import type { Product } from "@/lib/store/types";

const ShareModal = dynamic(
  () => import("@/components/store/ShareModal").then((m) => m.ShareModal),
  { ssr: false }
);

function WhatsAppGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.55 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42ZM12.07 21.8h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.86 9.86 0 0 1-1.52-5.26c0-5.45 4.44-9.89 9.91-9.89 2.64 0 5.13 1.03 7 2.9a9.82 9.82 0 0 1 2.9 7c0 5.45-4.44 9.89-9.89 9.89Zm5.42-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  );
}

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  /** Query string opcional para enlaces del producto (p. ej. "?aff=handle"). */
  hrefQuery?: string;
}

export function ProductCard({
  product,
  priority = false,
  hrefQuery,
}: ProductCardProps) {
  const router = useRouter();
  const addToCart = useShopStore((s) => s.addToCart);
  const toggleFavorite = useShopStore((s) => s.toggleFavorite);
  const favorites = useShopStore((s) => s.favorites);
  const cart = useShopStore((s) => s.cart);
  const hydrated = useShopStore((s) => s.hydrated);
  const [shareOpen, setShareOpen] = useState(false);

  const isFav = hydrated && favorites.includes(product.id);
  const cartQty = hydrated
    ? cart.find((item) => item.productId === product.id)?.qty ?? 0
    : 0;

  const sinPrecio = !(product.price > 0);
  const hasDiscount =
    product.onSale &&
    product.discountPercent !== null &&
    product.discountPercent > 0 &&
    product.price > 0 &&
    product.originalPrice > product.price;

  const commissionShort = product.allowAffiliates
    ? formatCommissionText(
        product.affiliateCommissionType,
        product.affiliateCommissionValue
      )
    : null;

  const baseDetailHref = `/tienda/${encodeURIComponent(product.slug || product.id)}`;
  const detailHref = hrefQuery ? `${baseDetailHref}${hrefQuery}` : baseDetailHref;

  const affiliateFromQuery = hrefQuery
    ? new URLSearchParams(hrefQuery.replace(/^\?/, "")).get("aff")
    : null;

  const shareUrl = shareOpen
    ? buildProductShareUrl(product.slug || product.id, {
        affiliateHandle: affiliateFromQuery,
      })
    : "";
  const shareMessage = shareOpen
    ? buildProductShareMessage(
        {
          name: product.name,
          price: product.price,
          originalPrice: product.originalPrice,
          discountPercent: product.discountPercent,
          categoryName: product.categoryName,
        },
        shareUrl
      )
    : "";

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    useCatalogStore.getState().registerProducts([product]);
    addToCart({ productId: product.id, qty: 1 });
    toast.success("Añadido al carrito", {
      description: sinPrecio
        ? `${product.name} · precio a confirmar por WhatsApp`
        : `${product.name} · ${formatPriceLabel(product.price)}`,
    });
  };

  const handleOrderNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    useCatalogStore.getState().registerProducts([product]);
    if (cartQty === 0) {
      addToCart({ productId: product.id, qty: 1 });
    }
    const checkoutUrl = affiliateFromQuery
      ? `/tienda/checkout?aff=${encodeURIComponent(affiliateFromQuery)}`
      : "/tienda/checkout";
    router.push(checkoutUrl);
  };

  const handleFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(product.id);
    toast(isFav ? "Quitado de favoritos" : "Guardado en favoritos", {
      description: product.name,
    });
  };

  return (
    <article className="group">
      {/* Tarjeta todo-imagen compacta (estilo NOVA MODA) */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.5rem] bg-zinc-100 shadow-xs ring-1 ring-zinc-200/80 transition duration-300 group-hover:shadow-lg group-hover:shadow-violet-900/10 group-hover:ring-violet-300">
        <Link
          href={detailHref}
          aria-label={`Ver ${product.name}`}
          className="block h-full w-full focus-visible:outline-none"
        >
          <LazyImage
            src={product.image}
            alt={product.name}
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            wrapperClassName="h-full w-full"
            className="transition-transform duration-500 group-hover:scale-[1.06]"
          />
        </Link>

        {/* Degradado inferior sutil para contraste de las acciones sobre la foto */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/40 via-black/15 to-transparent transition-opacity duration-300 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100" />

        {/* Insignias superiores izquierda */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 right-20 flex flex-wrap items-center gap-1">
          {hasDiscount ? (
            <span className="inline-flex items-center rounded-full bg-rose-600 px-2.5 py-0.5 text-[10.5px] font-bold text-white shadow-xs tabular-nums">
              -{product.discountPercent}%
            </span>
          ) : product.onSale ? (
            <span className="inline-flex items-center rounded-full bg-rose-600 px-2.5 py-0.5 text-[10.5px] font-bold text-white shadow-xs">
              Oferta
            </span>
          ) : null}

          {product.featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-950/85 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
              <Sparkles className="h-2.5 w-2.5 text-violet-300" />
              Top
            </span>
          )}

          {commissionShort && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
              <Handshake className="h-2.5 w-2.5" />
              {commissionShort}
            </span>
          )}
        </div>

        {/* Acciones rápidas superiores derecha: compartir + favorito */}
        <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShareOpen(true);
            }}
            aria-label={`Compartir ${product.name}`}
            title="Compartir por WhatsApp o Facebook"
            className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-white/92 text-zinc-700 shadow-xs backdrop-blur-xs transition hover:scale-105 hover:text-[#6018F8]"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleFav}
            aria-label={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
            className={`flex h-8.5 w-8.5 items-center justify-center rounded-full shadow-xs backdrop-blur-xs transition hover:scale-105 ${
              isFav
                ? "bg-rose-50 text-rose-600"
                : "bg-white/92 text-zinc-700 hover:text-rose-600"
            }`}
          >
            <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
          </button>
        </div>

        {/* Acciones rápidas inferiores: Pedir (WhatsApp) + Carrito circular */}
        <div className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-2 opacity-100 transition-all duration-300 sm:inset-x-3 sm:bottom-3 md:translate-y-14 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100">
          <button
            type="button"
            onClick={handleOrderNow}
            className="flex h-9.5 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#6018F8] px-3 text-xs font-semibold text-white shadow-sm shadow-violet-950/25 transition hover:bg-[#5010E8] sm:h-10 sm:text-sm"
          >
            <WhatsAppGlyph className="h-4 w-4 shrink-0" />
            <span className="truncate">Pedir</span>
          </button>
          <button
            type="button"
            onClick={handleAdd}
            aria-label={`Agregar ${product.name} al carrito`}
            title="Agregar al carrito"
            className={`relative flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-full shadow-sm backdrop-blur-xs transition hover:scale-105 sm:h-10 sm:w-10 ${
              cartQty > 0
                ? "bg-zinc-950 text-white"
                : "bg-white/95 text-zinc-900 hover:bg-white"
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            {cartQty > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#6018F8] px-1 text-[10px] font-bold leading-none text-white shadow-xs tabular-nums">
                {cartQty > 9 ? "9+" : cartQty}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Pie mínimo: nombre, vendedor y precio */}
      <div className="mt-2.5 px-1">
        <Link href={detailHref} className="block focus-visible:outline-none">
          <h3 className="truncate font-display text-sm font-semibold text-zinc-950 transition group-hover:text-[#6018F8]">
            {product.name}
          </h3>
        </Link>

        {product.owner?.handle && (
          <Link
            href={`/tienda/vendedor/${encodeURIComponent(product.owner.handle)}`}
            className="mt-0.5 inline-flex max-w-full items-center gap-1.5 text-[11px] font-medium text-zinc-500 transition hover:text-[#6018F8]"
          >
            {product.owner.avatarUrl ? (
              <img
                src={product.owner.avatarUrl}
                alt={product.owner.displayName}
                className="h-4 w-4 shrink-0 rounded-full border border-zinc-200 object-cover"
              />
            ) : (
              <Store className="h-3 w-3 shrink-0 text-zinc-400" />
            )}
            <span className="truncate">Por {product.owner.displayName}</span>
            {product.owner.reputation &&
              product.owner.reputation.reviewCount > 0 && (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 tabular-nums">
                  <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-500" />
                  {product.owner.reputation.averageRating.toFixed(1)}
                </span>
              )}
          </Link>
        )}

        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span
            className={`font-display text-sm font-bold tabular-nums ${
              hasDiscount
                ? "text-rose-600"
                : sinPrecio
                  ? "text-violet-700"
                  : "text-zinc-950"
            }`}
          >
            {formatPriceLabel(product.price)}
          </span>
          {hasDiscount && (
            <>
              <span className="text-xs font-medium text-zinc-400 line-through tabular-nums">
                {formatPrice(product.originalPrice)}
              </span>
              <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10.5px] font-bold leading-none text-rose-700 tabular-nums">
                -{product.discountPercent}%
              </span>
            </>
          )}
        </div>
      </div>

      {shareOpen && (
        <ShareModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          title={product.name}
          subtitle={`${formatPriceLabel(product.price)} · ${product.categoryName}`}
          url={shareUrl}
          message={shareMessage}
          quote={`${product.name} (${formatPriceLabel(product.price)}) en Deve Tienda`}
          image={product.image}
          previewImagePath={buildSharePreviewImagePath({
            product: product.slug || product.id,
          })}
          isAffiliateLink={Boolean(affiliateFromQuery)}
        />
      )}
    </article>
  );
}
