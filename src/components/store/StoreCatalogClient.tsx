"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ChevronRight,
  Handshake,
  Loader2,
  PackageOpen,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Store,
  Tag,
  X,
} from "lucide-react";
import { PaginationControls } from "@/components/store/PaginationControls";
import { ProductCard } from "@/components/store/ProductCard";
import {
  DEFAULT_FILTERS,
  SORT_OPTIONS,
  activeFilterCount,
  priceCeilingFromMax,
  useCatalogMeta,
  useCategories,
} from "@/lib/store/catalog";
import { formatPrice } from "@/lib/store/format";
import type {
  ApiCatalogMeta,
  CategoryView,
  ProductView,
} from "@/lib/store/powergy-api";
import type { FilterState, SortId } from "@/lib/store/types";
import { useCatalogFeed } from "@/lib/store/useCatalogFeed";

function parseSort(raw: string | null): SortId {
  if (
    raw === "recientes" ||
    raw === "destacados" ||
    raw === "precio-asc" ||
    raw === "precio-desc" ||
    raw === "nuevos"
  ) {
    return raw;
  }
  return "recientes";
}

interface StoreCatalogClientProps {
  initialCategories?: CategoryView[];
  initialProducts?: ProductView[];
  initialTotalItems?: number | null;
  initialTotalPages?: number;
  initialMeta?: ApiCatalogMeta | null;
  lockedCategory?: string;
  lockedCategoryName?: string;
}

export function StoreCatalogClient({
  initialCategories = [],
  initialProducts = [],
  initialTotalItems = null,
  initialTotalPages = 0,
  initialMeta = null,
  lockedCategory,
  lockedCategoryName,
}: StoreCatalogClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const productsTopRef = useRef<HTMLDivElement | null>(null);
  const headerCardRef = useRef<HTMLElement | null>(null);
  const inlineSearchInputRef = useRef<HTMLInputElement | null>(null);
  const dockedSearchInputRef = useRef<HTMLInputElement | null>(null);
  const storeCategories = useCategories();
  const storeMeta = useCatalogMeta();

  const categories =
    storeCategories.length > 0 ? storeCategories : initialCategories;
  const meta = storeMeta ?? initialMeta;

  const urlCatRaw = lockedCategory
    ? ""
    : (searchParams.get("categoria")?.trim() ?? "");
  const urlCats = useMemo(() => {
    if (!urlCatRaw) return [];
    return Array.from(
      new Set(
        urlCatRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
  }, [urlCatRaw]);
  const urlQ = searchParams.get("q")?.trim() ?? "";
  const urlMaxRaw = Number(searchParams.get("max") ?? "0");
  const urlMaxPrice =
    Number.isFinite(urlMaxRaw) && urlMaxRaw > 0 ? Math.round(urlMaxRaw) : 0;
  const urlOffers = searchParams.get("ofertas") === "1";
  const urlAffiliates = searchParams.get("afiliados") === "1";
  const urlSort = parseSort(searchParams.get("orden"));
  const urlKey = `${lockedCategory ?? ""}|${urlCats.join(",")}|${urlQ}|${urlMaxPrice}|${urlOffers ? "1" : "0"}|${urlAffiliates ? "1" : "0"}|${urlSort}`;

  const urlFilters = useMemo<FilterState>(
    () => ({
      ...DEFAULT_FILTERS,
      q: urlQ,
      cats: urlCats,
      maxPrice: urlMaxPrice,
      onlyOffers: urlOffers,
      onlyAffiliates: urlAffiliates,
      sort: urlSort,
    }),
    [urlCats, urlQ, urlMaxPrice, urlOffers, urlAffiliates, urlSort]
  );

  const [override, setOverride] = useState<{
    key: string;
    filters: FilterState;
  } | null>(null);
  const filters =
    override && override.key === urlKey ? override.filters : urlFilters;

  const setFilters = (
    updater: FilterState | ((prev: FilterState) => FilterState)
  ) => {
    setOverride((prev) => {
      const current = prev && prev.key === urlKey ? prev.filters : urlFilters;
      const next = typeof updater === "function" ? updater(current) : updater;
      return { key: urlKey, filters: next };
    });
  };

  const [showFilters, setShowFilters] = useState(false);
  const [isSearchDocked, setIsSearchDocked] = useState(false);

  useEffect(() => {
    const el = headerCardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsSearchDocked(
          !entry.isIntersecting && entry.boundingClientRect.bottom <= 52
        );
      },
      {
        rootMargin: "-49px 0px 0px 0px",
        threshold: 0,
      }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (
      !isSearchDocked &&
      dockedSearchInputRef.current &&
      document.activeElement === dockedSearchInputRef.current
    ) {
      inlineSearchInputRef.current?.focus({ preventScroll: true });
    }
  }, [isSearchDocked]);

  useEffect(() => {
    if (!showFilters) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowFilters(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showFilters]);

  const ceiling = useMemo(
    () => priceCeilingFromMax(meta?.maxPriceUsd),
    [meta?.maxPriceUsd]
  );

  const {
    items: feedItems,
    totalItems: feedTotalItems,
    page: feedPage,
    totalPages: feedTotalPages,
    pageSize: feedPageSize,
    setPage: setFeedPage,
    isPaginated: feedIsPaginated,
    hasMore: feedHasMore,
    loadingInitial: feedLoadingInitial,
    loadingMore: feedLoadingMore,
    error: feedError,
    loadMoreError: feedLoadMoreError,
    retry: feedRetry,
    loadMore: feedLoadMore,
    sentinelRef,
  } = useCatalogFeed({
    filters,
    lockedCategory,
    pageSize: 20,
    cursorLimit: 12,
  });

  // Usa los productos pre-renderizados del servidor (SSR) en el primer pintado cuando no hay filtros activos
  const isDefaultView =
    !filters.q.trim() &&
    filters.cats.length === 0 &&
    filters.maxPrice === 0 &&
    !filters.onlyOffers &&
    !filters.onlyAffiliates &&
    filters.sort === "recientes" &&
    feedPage === 1;

  const usingSsrFallback =
    feedLoadingInitial && isDefaultView && initialProducts.length > 0;
  const visibleItems = usingSsrFallback ? initialProducts : feedItems;
  const visibleTotalItems = usingSsrFallback
    ? initialTotalItems
    : feedTotalItems;
  const visibleTotalPages = usingSsrFallback
    ? initialTotalPages
    : feedTotalPages;
  const showSkeleton = feedLoadingInitial && !usingSsrFallback;

  const activeCount = activeFilterCount(filters);
  const hasAnyFilter = activeCount > 0 || Boolean(filters.q.trim());

  const basePath = lockedCategory
    ? `/tienda/categoria/${encodeURIComponent(lockedCategory)}`
    : "/tienda";

  const buildQueryString = (
    next: FilterState,
    includeCategories: boolean
  ) => {
    const params = new URLSearchParams();
    if (includeCategories && next.cats.length > 0) {
      params.set("categoria", next.cats.join(","));
    }
    if (next.q.trim()) params.set("q", next.q.trim());
    if (next.maxPrice > 0) params.set("max", String(Math.round(next.maxPrice)));
    if (next.onlyOffers) params.set("ofertas", "1");
    if (next.onlyAffiliates) params.set("afiliados", "1");
    if (next.sort !== "recientes") params.set("orden", next.sort);
    return params.toString();
  };

  const updateUrl = (next: FilterState) => {
    const qs = buildQueryString(next, !lockedCategory);
    router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
  };

  const toggleCategory = (slug: string) => {
    if (lockedCategory) {
      if (slug === lockedCategory) {
        const qs = buildQueryString({ ...filters, cats: [] }, false);
        router.push(qs ? `/tienda?${qs}` : "/tienda");
        return;
      }
      const nextCats = [lockedCategory, slug];
      const qs = buildQueryString({ ...filters, cats: nextCats }, true);
      router.push(qs ? `/tienda?${qs}` : "/tienda");
      return;
    }

    const exists = filters.cats.includes(slug);
    const nextCats = exists
      ? filters.cats.filter((c) => c !== slug)
      : [...filters.cats, slug];
    const next: FilterState = { ...filters, cats: nextCats };
    setFilters(next);
    updateUrl(next);
  };

  const toggleOffers = () => {
    const next: FilterState = { ...filters, onlyOffers: !filters.onlyOffers };
    setFilters(next);
    updateUrl(next);
  };

  const toggleAffiliates = () => {
    const next: FilterState = {
      ...filters,
      onlyAffiliates: !filters.onlyAffiliates,
    };
    setFilters(next);
    updateUrl(next);
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    router.replace(basePath, { scroll: false });
  };

  const activeCategoryObj = lockedCategory
    ? categories.find((c) => c.slug === lockedCategory)
    : filters.cats.length === 1
      ? categories.find((c) => c.slug === filters.cats[0])
      : null;

  const activeCategoryTitle =
    activeCategoryObj?.name ?? lockedCategoryName ?? null;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      {/* Barra fija compacta al hacer scroll: solo buscador + botón Filtros */}
      <div
        aria-hidden={!isSearchDocked}
        className={`fixed inset-x-0 top-12 z-30 border-b border-zinc-200/80 bg-white/95 shadow-sm shadow-zinc-900/5 backdrop-blur-md transition-all duration-200 ease-out ${
          isSearchDocked
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-2 opacity-0"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              ref={dockedSearchInputRef}
              type="search"
              value={filters.q}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, q: e.target.value }))
              }
              placeholder="Buscar productos..."
              aria-label="Buscar productos"
              tabIndex={isSearchDocked ? 0 : -1}
              className="h-9.5 w-full rounded-full border border-zinc-200 bg-zinc-50/80 pl-10 pr-9 text-sm text-zinc-950 placeholder:text-zinc-400 transition focus:border-violet-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
            {filters.q && (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, q: "" }))}
                aria-label="Limpiar búsqueda"
                tabIndex={isSearchDocked ? 0 : -1}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters(true)}
            aria-expanded={showFilters}
            aria-haspopup="dialog"
            tabIndex={isSearchDocked ? 0 : -1}
            className={`inline-flex h-9.5 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition sm:px-4 ${
              showFilters || activeCount > 0
                ? "border-violet-300 bg-violet-50 text-violet-800"
                : "border-zinc-200 bg-white text-zinc-800 hover:border-violet-300 hover:bg-violet-50/60"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filtros</span>
            {activeCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#6018F8] px-1.5 text-[10px] font-bold text-white tabular-nums">
                {activeCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Breadcrumb semántico cuando es una página de categoría SEO */}
      {lockedCategory && (
        <nav
          aria-label="Ruta de navegación"
          className="mb-4 flex flex-wrap items-center gap-1.5 text-xs font-medium text-zinc-500"
        >
          <Link href="/" className="hover:text-violet-700">
            Inicio
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/tienda" className="hover:text-violet-700">
            Tienda
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-semibold text-zinc-900">
            {activeCategoryTitle ?? lockedCategory}
          </span>
        </nav>
      )}

      {/* Cabecera editorial de la tienda */}
      <section
        ref={headerCardRef}
        className="animate-fade-up relative overflow-hidden rounded-3xl border border-zinc-200/90 bg-white/90 p-5 shadow-xs backdrop-blur-xs sm:p-7 lg:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-violet-500/12 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800">
              <Sparkles className="h-3.5 w-3.5 text-violet-600" />
              Deve Tienda · Tecnología y Repuestos en Cuba
            </span>
            <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-4xl lg:text-[2.5rem]">
              {activeCategoryTitle
                ? `${activeCategoryTitle} en Cuba`
                : filters.onlyOffers
                  ? "Ofertas y rebajas activas"
                  : "Catálogo de tecnología y repuestos"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-700">
            {meta && meta.totalActive > 0 && (
              <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 tabular-nums">
                {meta.totalActive}{" "}
                {meta.totalActive === 1
                  ? "producto disponible"
                  : "productos disponibles"}
              </span>
            )}
            <Link
              href="/tienda/admin"
              className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-3.5 py-1.5 text-white transition hover:bg-[#6018F8]"
            >
              <Store className="h-3.5 w-3.5" />
              Publicar o afiliarme con Google
            </Link>
          </div>
        </div>

        {/* Buscador y controles principales */}
        <div className="relative mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              ref={inlineSearchInputRef}
              type="search"
              value={filters.q}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, q: e.target.value }))
              }
              placeholder="Buscar por nombre, marca, modelo o especificaciones..."
              aria-label="Buscar productos"
              className="h-11 w-full rounded-full border border-zinc-200 bg-white pl-10 pr-9 text-sm text-zinc-950 placeholder:text-zinc-400 transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
            {filters.q && (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, q: "" }))}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filters.sort}
              onChange={(e) => {
                const next: FilterState = {
                  ...filters,
                  sort: parseSort(e.target.value),
                };
                setFilters(next);
                updateUrl(next);
              }}
              aria-label="Ordenar productos"
              className="h-11 min-w-0 flex-1 rounded-full border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-800 transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 sm:flex-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowFilters(true)}
              aria-expanded={showFilters}
              aria-haspopup="dialog"
              className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition ${
                showFilters || activeCount > 0
                  ? "border-violet-300 bg-violet-50 text-violet-800"
                  : "border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filtros</span>
              {activeCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#6018F8] px-1.5 text-[10px] font-bold text-white">
                  {activeCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Enlaces reales (<Link>) de categorías: visibles en escritorio/tablet; en móvil van en el sidebar de Filtros */}
        {categories.length > 0 && (
          <nav
            aria-label="Categorías de la tienda"
            className="relative mt-4 hidden flex-wrap items-center gap-2 md:flex"
          >
            <Link
              href="/tienda"
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                !lockedCategory && filters.cats.length === 0
                  ? "bg-zinc-950 text-white shadow-xs"
                  : "border border-zinc-200 bg-white text-zinc-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800"
              }`}
            >
              Todo
            </Link>
            {categories.map((cat) => {
              const selected =
                lockedCategory === cat.slug || filters.cats.includes(cat.slug);
              return (
                <Link
                  key={cat.apiId}
                  href={`/tienda/categoria/${encodeURIComponent(cat.slug)}`}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? "bg-[#6018F8] text-white shadow-xs shadow-violet-600/25"
                      : "border border-zinc-200 bg-white text-zinc-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800"
                  }`}
                >
                  {cat.name}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={toggleOffers}
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filters.onlyOffers
                  ? "bg-rose-600 text-white shadow-xs"
                  : "border border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100"
              }`}
            >
              <Tag className="h-3 w-3" />
              Solo ofertas
            </button>
            <button
              type="button"
              onClick={toggleAffiliates}
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filters.onlyAffiliates
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "border border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100"
              }`}
            >
              <Handshake className="h-3 w-3" />
              Con comisión para afiliados
            </button>
          </nav>
        )}
      </section>

      {/* Sidebar lateral de filtros (estilo NOVA MODA, con animación suave) */}
      <div
        className={`fixed inset-0 z-[60] flex transition-[visibility] duration-300 ${
          showFilters ? "visible" : "pointer-events-none invisible"
        }`}
        role="dialog"
        aria-modal={showFilters ? "true" : undefined}
        aria-hidden={!showFilters}
        aria-label="Filtros de la tienda"
      >
        <div
          aria-hidden="true"
          onClick={() => setShowFilters(false)}
          className={`fixed inset-0 bg-zinc-950/50 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
            showFilters ? "opacity-100" : "opacity-0"
          }`}
        />

        <aside
          className={`relative z-10 flex h-full w-[88%] max-w-sm flex-col bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
            showFilters ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#6018F8]" />
              <h2 className="text-sm font-bold text-zinc-950">Filtros</h2>
              {activeCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#6018F8] px-1.5 text-[10px] font-bold text-white">
                  {activeCount}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
                >
                  <RotateCcw className="h-3 w-3" />
                  Limpiar
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                aria-label="Cerrar filtros"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
            {/* Categorías (selección múltiple) */}
            {categories.length > 0 && (
              <div>
                <p className="mb-2.5 text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">
                  Categoría
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (lockedCategory) {
                        const qs = buildQueryString(
                          { ...filters, cats: [] },
                          false
                        );
                        router.push(qs ? `/tienda?${qs}` : "/tienda");
                        return;
                      }
                      const next: FilterState = { ...filters, cats: [] };
                      setFilters(next);
                      updateUrl(next);
                    }}
                    aria-pressed={!lockedCategory && filters.cats.length === 0}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      !lockedCategory && filters.cats.length === 0
                        ? "bg-zinc-950 text-white shadow-xs"
                        : "border border-zinc-200 bg-white text-zinc-700 hover:border-violet-300"
                    }`}
                  >
                    Todo
                  </button>
                  {categories.map((cat) => {
                    const checked =
                      lockedCategory === cat.slug ||
                      filters.cats.includes(cat.slug);
                    return (
                      <button
                        key={cat.apiId}
                        type="button"
                        onClick={() => toggleCategory(cat.slug)}
                        aria-pressed={checked}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          checked
                            ? "bg-[#6018F8] text-white shadow-xs shadow-violet-600/25"
                            : "border border-zinc-200 bg-white text-zinc-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800"
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Precio máximo */}
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="sidebar-max-price-range"
                  className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500"
                >
                  Precio máximo
                </label>
                <span className="text-xs font-semibold text-violet-700 tabular-nums">
                  {filters.maxPrice > 0
                    ? `Hasta ${formatPrice(filters.maxPrice)}`
                    : "Sin límite"}
                </span>
              </div>
              <input
                id="sidebar-max-price-range"
                type="range"
                min={0}
                max={ceiling}
                step={Math.max(5, Math.round(ceiling / 40))}
                value={filters.maxPrice}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    maxPrice: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#6018F8]"
              />
              <div className="mt-1 flex justify-between text-[11px] text-zinc-500 tabular-nums">
                <span>Sin límite</span>
                <span>{formatPrice(ceiling)}</span>
              </div>
            </div>

            {/* Otros */}
            <div>
              <p className="mb-2.5 text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">
                Otros
              </p>
              <div className="space-y-2.5">
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-xs font-semibold text-zinc-800">
                  <span className="inline-flex items-center gap-2">
                    <Tag className="h-3.5 w-3.5 text-rose-600" />
                    Solo ofertas
                  </span>
                  <input
                    type="checkbox"
                    checked={filters.onlyOffers}
                    onChange={toggleOffers}
                    className="h-4 w-4 rounded accent-rose-600"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-xs font-semibold text-zinc-800">
                  <span className="inline-flex items-center gap-2">
                    <Handshake className="h-3.5 w-3.5 text-emerald-600" />
                    Con comisión de afiliados
                  </span>
                  <input
                    type="checkbox"
                    checked={filters.onlyAffiliates}
                    onChange={toggleAffiliates}
                    className="h-4 w-4 rounded accent-emerald-600"
                  />
                </label>
              </div>
            </div>

            {/* Ordenar por */}
            <div>
              <label
                htmlFor="sidebar-sort-select"
                className="mb-2.5 block text-xs font-bold uppercase tracking-[0.14em] text-zinc-500"
              >
                Ordenar por
              </label>
              <select
                id="sidebar-sort-select"
                value={filters.sort}
                onChange={(e) => {
                  const next: FilterState = {
                    ...filters,
                    sort: parseSort(e.target.value),
                  };
                  setFilters(next);
                  updateUrl(next);
                }}
                className="h-10 w-full rounded-full border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-800 transition focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-zinc-200 bg-white px-5 py-4">
            <button
              type="button"
              onClick={() => setShowFilters(false)}
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#6018F8] px-5 text-sm font-semibold text-white shadow-sm shadow-violet-600/25 transition hover:bg-[#5010E8]"
            >
              {typeof visibleTotalItems === "number"
                ? `Ver ${visibleTotalItems} ${visibleTotalItems === 1 ? "producto" : "productos"}`
                : "Ver resultados"}
            </button>
          </div>
        </aside>
      </div>

      {/* Resumen de resultados */}
      <div
        ref={productsTopRef}
        className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-zinc-600"
      >
        <div>
          {!showSkeleton && !feedError && (
            <span>
              {typeof visibleTotalItems === "number"
                ? `${visibleTotalItems} ${visibleTotalItems === 1 ? "producto encontrado" : "productos encontrados"}`
                : `${visibleItems.length} ${visibleItems.length === 1 ? "producto" : "productos"}`}
            </span>
          )}
        </div>
        {hasAnyFilter && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 font-semibold text-violet-700 hover:text-violet-900"
          >
            <X className="h-3.5 w-3.5" />
            Quitar filtros
          </button>
        )}
      </div>

      {/* Estado de carga inicial */}
      {showSkeleton ? (
        <div className="mt-5 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-2.5">
              <div className="aspect-[4/5] animate-pulse rounded-[1.5rem] bg-zinc-200/70" />
              <div className="space-y-1.5 px-1">
                <div className="h-4 w-4/5 animate-pulse rounded bg-zinc-200/70" />
                <div className="h-3.5 w-1/3 animate-pulse rounded bg-zinc-200/70" />
              </div>
            </div>
          ))}
        </div>
      ) : feedError && !usingSsrFallback ? (
        <div className="mt-8 rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-xs">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-zinc-950">
            No pudimos cargar el catálogo
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-600">
            {feedError}
          </p>
          <button
            type="button"
            onClick={feedRetry}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#6018F8] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5010E8]"
          >
            <RefreshCw className="h-4 w-4" />
            Reintentar
          </button>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-zinc-200 bg-white px-6 py-14 text-center shadow-xs">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <PackageOpen className="h-7 w-7" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-zinc-950">
            {hasAnyFilter
              ? "No encontramos productos con esos filtros"
              : lockedCategory
                ? `Aún no hay productos en ${activeCategoryTitle ?? "esta categoría"}`
                : "Aún no hay productos publicados"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600">
            {hasAnyFilter
              ? "Prueba ajustando la búsqueda o limpiando los filtros activos."
              : "Cuando publiques categorías y productos en el panel de administración de Deve aparecerán aquí automáticamente."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {hasAnyFilter ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 rounded-full bg-[#6018F8] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5010E8]"
              >
                Limpiar filtros
              </button>
            ) : lockedCategory ? (
              <Link
                href="/tienda"
                className="inline-flex items-center gap-2 rounded-full bg-[#6018F8] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5010E8]"
              >
                Ver todo el catálogo
              </Link>
            ) : (
              <Link
                href="/tienda/admin"
                className="inline-flex items-center gap-2 rounded-full bg-[#6018F8] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5010E8]"
              >
                <ShieldCheck className="h-4 w-4" />
                Ir al panel Admin
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {visibleItems.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={index < 4}
              />
            ))}
          </div>

          {feedIsPaginated ? (
            <PaginationControls
              page={feedPage}
              totalPages={visibleTotalPages}
              totalItems={visibleTotalItems}
              pageSize={feedPageSize}
              onPageChange={setFeedPage}
              scrollTargetRef={productsTopRef}
            />
          ) : (
            <div className="mt-8 flex flex-col items-center">
              <div ref={sentinelRef} className="h-1 w-full" />
              {feedLoadingMore && (
                <p className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-600">
                  <Loader2 className="h-4 w-4 animate-spin text-violet-600" />
                  Cargando más productos…
                </p>
              )}
              {feedLoadMoreError && (
                <button
                  type="button"
                  onClick={feedRetry}
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Error al cargar más · Reintentar
                </button>
              )}
              {!feedLoadingMore && feedHasMore && !feedLoadMoreError && (
                <button
                  type="button"
                  onClick={feedLoadMore}
                  className="rounded-full border border-zinc-200 bg-white px-5 py-2 text-xs font-semibold text-zinc-800 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800"
                >
                  Cargar más productos
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
