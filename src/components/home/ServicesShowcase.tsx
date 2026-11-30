"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CheckCircle2, Sparkles, Stethoscope } from "lucide-react";
import {
  isCustomVisualService,
  ServiceTileArt,
} from "@/components/visuals/ServiceTileArt";
import {
  services,
  type ServiceItem,
  type ServiceVertical,
} from "@/data/services";

type FilterValue = "all" | ServiceVertical;
type BentoRole = "hero" | "wide" | "compact";

interface BentoLayoutSpec {
  spanClass: string;
  role: BentoRole;
  highlight?: string;
  heroPills?: string[];
}

type BentoEntry =
  | { id: "consulta"; kind: "consulta" }
  | { id: string; kind: "service"; service: ServiceItem };

const tabs: { value: FilterValue; label: string; count: number }[] = [
  { value: "all", label: "Todos", count: services.length + 1 },
  {
    value: "desarrollo",
    label: "Desarrollo Digital",
    count: services.filter((s) => s.vertical === "desarrollo").length,
  },
  {
    value: "soporte",
    label: "Soporte Técnico",
    count: services.filter((s) => s.vertical === "soporte").length + 1,
  },
];

const SERVICE_HIGHLIGHTS: Record<string, string> = {
  "desarrollo-ecommerce": "Tienda 24/7 · SSL y WhatsApp",
  "catalogo-digital": "Filtros rápidos + WhatsApp",
  "sistema-de-reservas": "Agenda y recordatorios",
  "software-a-medida": "Desde 8,000 CUP · Web y Android",
  "reparacion-tecnica": "Desde 500 CUP · 90 días garantía",
  "mantenimiento-preventivo": "Limpieza térmica y optimización",
  "paquete-utilidades": "Drivers, ofimática y seguridad",
};

const HERO_PILLS: Record<string, string[]> = {
  "desarrollo-ecommerce": [
    "Carrito + WhatsApp",
    "SEO listo para Google",
    "Panel propio",
  ],
  consulta: ["Respuesta < 24h", "100% sin costo", "Ticket con fotos"],
};

function getBentoEntries(filter: FilterValue): BentoEntry[] {
  const consulta: BentoEntry = { id: "consulta", kind: "consulta" };

  if (filter === "desarrollo") {
    return services
      .filter((s) => s.vertical === "desarrollo")
      .map((service) => ({ id: service.slug, kind: "service", service }));
  }

  if (filter === "soporte") {
    return [
      consulta,
      ...services
        .filter((s) => s.vertical === "soporte")
        .map((service) => ({
          id: service.slug,
          kind: "service" as const,
          service,
        })),
    ];
  }

  // "all": E-commerce primero como tarjeta héroe + Consulta Gratis en destaque superior derecho
  const [ecommerce, ...rest] = services;
  const entries: BentoEntry[] = [];
  if (ecommerce) {
    entries.push({ id: ecommerce.slug, kind: "service", service: ecommerce });
  }
  entries.push(consulta);
  for (const service of rest) {
    entries.push({ id: service.slug, kind: "service", service });
  }
  return entries;
}

function getBentoLayout(id: string, filter: FilterValue): BentoLayoutSpec {
  if (filter === "desarrollo") {
    switch (id) {
      case "desarrollo-ecommerce":
        return {
          role: "hero",
          spanClass:
            "col-span-2 min-h-[370px] md:col-span-3 md:row-span-2 md:min-h-[450px] lg:col-span-5 lg:row-span-2 lg:min-h-0",
          highlight: SERVICE_HIGHLIGHTS[id],
          heroPills: HERO_PILLS[id],
        };
      case "catalogo-digital":
        return {
          role: "wide",
          spanClass:
            "col-span-2 min-h-[205px] md:col-span-3 md:min-h-[208px] lg:col-span-7 lg:row-span-1 lg:min-h-0",
          highlight: SERVICE_HIGHLIGHTS[id],
        };
      case "sistema-de-reservas":
        return {
          role: "compact",
          spanClass:
            "col-span-1 min-h-[205px] md:col-span-3 md:min-h-[208px] lg:col-span-3 lg:row-span-1 lg:min-h-0",
        };
      default:
        return {
          role: "wide",
          spanClass:
            "col-span-1 min-h-[205px] md:col-span-6 md:min-h-[200px] lg:col-span-4 lg:row-span-1 lg:min-h-0",
          highlight: SERVICE_HIGHLIGHTS[id],
        };
    }
  }

  if (filter === "soporte") {
    switch (id) {
      case "consulta":
        return {
          role: "hero",
          spanClass:
            "col-span-2 min-h-[300px] md:col-span-3 md:row-span-2 md:min-h-[430px] lg:col-span-5 lg:row-span-2 lg:min-h-0",
          highlight: "Diagnóstico online o presencial",
          heroPills: HERO_PILLS.consulta,
        };
      case "reparacion-tecnica":
        return {
          role: "wide",
          spanClass:
            "col-span-2 min-h-[205px] md:col-span-3 md:min-h-[208px] lg:col-span-7 lg:row-span-1 lg:min-h-0",
          highlight: SERVICE_HIGHLIGHTS[id],
        };
      case "mantenimiento-preventivo":
        return {
          role: "wide",
          spanClass:
            "col-span-1 min-h-[205px] md:col-span-3 md:min-h-[208px] lg:col-span-4 lg:row-span-1 lg:min-h-0",
          highlight: SERVICE_HIGHLIGHTS[id],
        };
      default:
        return {
          role: "compact",
          spanClass:
            "col-span-1 min-h-[205px] md:col-span-6 md:min-h-[200px] lg:col-span-3 lg:row-span-1 lg:min-h-0",
        };
    }
  }

  // filter === "all" — Matriz 12 cols × 3 filas sin huecos (5+4+3 / 5+3+4 / 5+4+3)
  switch (id) {
    case "desarrollo-ecommerce":
      return {
        role: "hero",
        spanClass:
          "col-span-2 min-h-[320px] md:col-span-3 md:row-span-2 md:min-h-[430px] lg:col-span-5 lg:row-span-2 lg:min-h-0",
        highlight: SERVICE_HIGHLIGHTS[id],
        heroPills: HERO_PILLS[id],
      };
    case "consulta":
      return {
        role: "wide",
        spanClass:
          "col-span-2 min-h-[186px] md:col-span-3 md:min-h-[208px] lg:col-span-4 lg:row-span-1 lg:min-h-0",
        highlight: "Respuesta < 24h · Sin compromiso",
      };
    case "catalogo-digital":
      return {
        role: "compact",
        spanClass:
          "col-span-1 min-h-[205px] md:col-span-3 md:min-h-[208px] lg:col-span-3 lg:row-span-1 lg:min-h-0",
      };
    case "sistema-de-reservas":
      return {
        role: "compact",
        spanClass:
          "col-span-1 min-h-[205px] md:col-span-3 md:min-h-[208px] lg:col-span-3 lg:row-span-1 lg:min-h-0",
      };
    case "software-a-medida":
      return {
        role: "wide",
        spanClass:
          "col-span-2 min-h-[196px] md:col-span-3 md:min-h-[208px] lg:col-span-4 lg:row-span-1 lg:min-h-0",
        highlight: SERVICE_HIGHLIGHTS[id],
      };
    case "reparacion-tecnica":
      return {
        role: "wide",
        spanClass:
          "col-span-2 min-h-[196px] md:col-span-2 md:min-h-[212px] lg:col-span-5 lg:row-span-1 lg:min-h-0",
        highlight: SERVICE_HIGHLIGHTS[id],
      };
    case "mantenimiento-preventivo":
      return {
        role: "wide",
        spanClass:
          "col-span-1 min-h-[205px] md:col-span-2 md:min-h-[212px] lg:col-span-4 lg:row-span-1 lg:min-h-0",
        highlight: SERVICE_HIGHLIGHTS[id],
      };
    default:
      return {
        role: "compact",
        spanClass:
          "col-span-1 min-h-[205px] md:col-span-2 md:min-h-[212px] lg:col-span-3 lg:row-span-1 lg:min-h-0",
      };
  }
}

export function ServicesShowcase({
  initialFilter = "all",
  heading = "Soluciones pensadas para impulsar tu negocio",
}: {
  initialFilter?: FilterValue;
  heading?: string;
}) {
  const [filter, setFilter] = useState<FilterValue>(initialFilter);
  const entries = getBentoEntries(filter);

  return (
    <section
      id="servicios"
      className="border-t border-zinc-200/60 bg-violet-50/30 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600">
              Servicios
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-zinc-950 sm:text-4xl">
              {heading}
            </h2>
          </div>

          {/* Filter pills */}
          <div
            role="tablist"
            aria-label="Filtrar servicios por categoría"
            className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-sm"
          >
            {tabs.map((tab) => {
              const active = filter === tab.value;
              return (
                <button
                  key={tab.value}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setFilter(tab.value)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                    active
                      ? "bg-[#6018F8] text-white shadow-sm shadow-violet-600/25"
                      : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-zinc-100 text-zinc-500"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric Bento Grid */}
        <div
          key={filter}
          className="animate-fade-up mt-10 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-6 lg:grid-cols-12 lg:auto-rows-[228px]"
        >
          {entries.map((entry) => {
            const layout = getBentoLayout(entry.id, filter);
            const isHero = layout.role === "hero";
            const isWide = layout.role === "wide";

            if (entry.kind === "consulta") {
              return (
                <Link
                  key="consulta"
                  href="/consulta"
                  className={`group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[1.5rem] bg-zinc-950 p-4 shadow-md ring-1 ring-emerald-400/25 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-900/20 hover:ring-emerald-400/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:rounded-[1.75rem] sm:p-5 ${
                    isHero ? "sm:p-6" : ""
                  } ${layout.spanClass}`}
                >
                  <Image
                    src="/images/services/v2-consulta.webp"
                    alt="Consulta técnica gratuita y diagnóstico online en Deve"
                    fill
                    sizes={
                      isHero || isWide
                        ? "(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 45vw"
                        : "(max-width: 768px) 50vw, 25vw"
                    }
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    className={`absolute inset-0 transition-opacity duration-300 ${
                      isHero
                        ? "bg-gradient-to-t from-zinc-950 via-zinc-950/75 via-45% to-emerald-950/30"
                        : "bg-gradient-to-t from-zinc-950/95 via-zinc-950/60 to-emerald-950/25 group-hover:via-zinc-950/50"
                    }`}
                  />

                  {/* Top bar */}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-bold text-zinc-950 shadow-sm">
                      <Stethoscope className="h-3.5 w-3.5" />
                      Consulta Gratis
                    </span>
                    <span className="inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full border border-white/15 bg-zinc-950/50 text-white backdrop-blur-md transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-emerald-400 group-hover:bg-emerald-500 group-hover:text-zinc-950">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>

                  {/* Content */}
                  <div className="relative z-10 mt-auto pt-4">
                    <h3
                      className={`font-display font-bold text-white drop-shadow-xs ${
                        isHero
                          ? "text-2xl leading-tight sm:text-3xl"
                          : "text-lg leading-snug sm:text-xl"
                      }`}
                    >
                      {isHero
                        ? "Diagnóstico técnico gratis"
                        : "Consulta y Defectación Gratis"}
                    </h3>
                    <p
                      className={`mt-1.5 text-zinc-200/95 ${
                        isHero
                          ? "max-w-md text-xs leading-relaxed sm:text-sm"
                          : "line-clamp-2 text-xs leading-relaxed"
                      }`}
                    >
                      {isHero
                        ? "Envía tu ticket online con fotos o coordina cita en La Habana para saber exactamente qué necesita tu equipo o proyecto."
                        : "Diagnóstico técnico sin costo ni compromiso en menos de 24 horas."}
                    </p>

                    {isHero && layout.heroPills && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {layout.heroPills.map((pill) => (
                          <span
                            key={pill}
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-100 backdrop-blur-xs"
                          >
                            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                            {pill}
                          </span>
                        ))}
                      </div>
                    )}

                    {isHero ? (
                      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs">
                        <span className="font-medium text-emerald-300">
                          {layout.highlight}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-white transition group-hover:text-emerald-300">
                          Solicitar ahora
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    ) : (
                      layout.highlight && (
                        <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          {layout.highlight}
                        </p>
                      )
                    )}
                  </div>
                </Link>
              );
            }

            const { service } = entry;
            const useCustomArt = isCustomVisualService(service.slug);
            const artVariant = isHero ? "hero" : isWide ? "wide" : "tile";

            return (
              <Link
                key={service.slug}
                href={`/servicios/${service.slug}`}
                className={`group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[1.5rem] bg-[#140736] p-4 shadow-md ring-1 ring-white/12 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-900/25 hover:ring-violet-400/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6018F8] sm:rounded-[1.75rem] sm:p-5 ${
                  isHero ? "sm:p-6" : ""
                } ${layout.spanClass}`}
              >
                {/* Visual layer */}
                <div className="absolute inset-0">
                  {useCustomArt ? (
                    <ServiceTileArt slug={service.slug} variant={artVariant} />
                  ) : (
                    <Image
                      src={service.thumbnail}
                      alt={service.title}
                      fill
                      sizes={
                        isHero || isWide
                          ? "(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 45vw"
                          : "(max-width: 768px) 50vw, (max-width: 1024px) 34vw, 25vw"
                      }
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                </div>

                {/* Contrast scrim tailored per bento role */}
                <div
                  className={`absolute inset-0 transition-opacity duration-300 ${
                    isHero
                      ? "bg-gradient-to-t from-[#09031b] via-[#09031b]/80 via-45% to-transparent"
                      : useCustomArt && isWide
                        ? "bg-gradient-to-t from-[#09031b]/95 via-[#09031b]/55 to-transparent sm:bg-gradient-to-tr sm:from-[#09031b]/96 sm:via-[#09031b]/65 sm:to-transparent"
                        : useCustomArt
                          ? "bg-gradient-to-t from-[#09031b]/96 via-[#09031b]/45 to-transparent"
                          : "bg-gradient-to-t from-zinc-950/95 via-zinc-950/55 to-zinc-950/15 group-hover:via-violet-950/50"
                  }`}
                />

                {/* Top bar */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold backdrop-blur-md sm:text-[11px] ${
                      isHero
                        ? "border border-violet-300/35 bg-[#6018F8]/85 text-white shadow-sm"
                        : service.vertical === "desarrollo"
                          ? "border border-white/20 bg-white/14 text-white"
                          : "border border-white/20 bg-zinc-950/65 text-white"
                    }`}
                  >
                    {isHero && <Sparkles className="h-3 w-3 text-violet-200" />}
                    {isHero
                      ? "Más solicitado · Desarrollo"
                      : service.vertical === "desarrollo"
                        ? "Desarrollo"
                        : "Soporte"}
                  </span>
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-zinc-950/45 text-white backdrop-blur-md transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-violet-400 group-hover:bg-[#6018F8] sm:h-8.5 sm:w-8.5">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>

                {/* Bottom typography & bento metadata */}
                <div
                  className={`relative z-10 mt-auto pt-4 ${
                    useCustomArt && isWide ? "sm:max-w-[66%]" : ""
                  }`}
                >
                  <h3
                    className={`font-display font-bold text-white drop-shadow-xs ${
                      isHero
                        ? "text-2xl leading-tight sm:text-3xl"
                        : isWide
                          ? "text-lg leading-snug sm:text-xl"
                          : "text-base leading-snug sm:text-lg"
                    }`}
                  >
                    {isHero ? "Tiendas E-commerce" : service.shortTitle}
                  </h3>
                  <p
                    className={`mt-1 text-zinc-200/95 ${
                      isHero
                        ? "max-w-md text-xs leading-relaxed sm:text-sm"
                        : isWide
                          ? "line-clamp-2 text-xs leading-relaxed"
                          : "line-clamp-2 text-[11px] leading-snug sm:text-xs"
                    }`}
                  >
                    {service.subtitle}
                  </p>

                  {isHero && layout.heroPills && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {layout.heroPills.map((pill) => (
                        <span
                          key={pill}
                          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-violet-100 backdrop-blur-xs"
                        >
                          <CheckCircle2 className="h-3 w-3 text-violet-300" />
                          {pill}
                        </span>
                      ))}
                    </div>
                  )}

                  {isHero ? (
                    <div className="mt-5 flex items-center justify-between border-t border-white/12 pt-3.5 text-xs">
                      <span className="truncate font-medium text-violet-200">
                        {layout.highlight ?? service.priceLabel}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 pl-2 font-semibold text-white transition group-hover:text-violet-300">
                        Ver detalles
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  ) : (
                    isWide &&
                    layout.highlight && (
                      <p className="mt-2.5 hidden items-center gap-1.5 text-[11px] font-semibold text-violet-200 sm:inline-flex">
                        <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                        {layout.highlight}
                      </p>
                    )
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
