"use client"

import { useState } from "react"
import Link from "next/link"
import { ChevronRight } from "lucide-react"
import type { Locale } from "@/lib/format"
import { num } from "@/lib/format"
import { CategoryIcon } from "@/components/category-icon"

export type ServiceCardItem = {
  id: string
  slug: string
  icon: string
  image: string
  name: string
  blurb: string
  priceLine: string
  marketNote: string | null
  href: string
  group: "travel" | "home" | "shop"
  pills: Array<{ id: string; href: string; name: string; priceText: string }>
  moreCount: number
}

type Tab = "all" | "travel" | "home" | "shop"

export function ServicesBrowser({ items, locale }: { items: ServiceCardItem[]; locale: Locale }) {
  const bn = locale === "bn"
  const [tab, setTab] = useState<Tab>("all")

  const travelN = items.filter((i) => i.group === "travel").length
  const homeN = items.filter((i) => i.group === "home").length
  const shopN = items.filter((i) => i.group === "shop").length

  const tabs: Array<{ id: Tab; label: string; count: number }> = [
    { id: "all", label: bn ? "সব সেবা" : "All", count: items.length },
    ...(travelN ? [{ id: "travel" as const, label: bn ? "ভ্রমণ ও বুকিং" : "Travel & booking", count: travelN }] : []),
    ...(homeN ? [{ id: "home" as const, label: bn ? "ঘরের সেবা" : "Home services", count: homeN }] : []),
    ...(shopN ? [{ id: "shop" as const, label: bn ? "দোকান" : "Shop", count: shopN }] : []),
  ]

  const shown = tab === "all" ? items : items.filter((i) => i.group === tab)

  return (
    <div>
      {tabs.length > 2 ? (
        <div className="-mx-3 mb-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:mb-4 sm:flex-wrap sm:px-0" role="tablist" aria-label={bn ? "সেবার বিভাগ" : "Service sections"}>
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className="chip shrink-0 gap-1.5"
              data-on={tab === t.id}
            >
              <span>{t.label}</span>
              <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums ${tab === t.id ? "bg-white/20 text-white" : "bg-canvas text-muted-foreground"}`}>
                {num(t.count, locale)}
              </span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="space-y-2.5 md:space-y-3">
        {shown.map((c) => (
          <article key={c.id} className="card card-lift group relative flex gap-2.5 overflow-hidden p-2.5 md:gap-5 md:p-4" aria-labelledby={`cat-${c.slug}`}>
            <span className="relative block w-24 shrink-0 self-start overflow-hidden rounded-xl bg-brand-soft sm:w-44 md:w-56">
              {c.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image} alt="" loading="lazy" decoding="async" className="aspect-[5/4] w-full object-cover transition duration-500 group-hover:scale-105 sm:aspect-[5/3]" />
              ) : (
                <span className="grid aspect-[5/4] w-full place-items-center text-brand sm:aspect-[5/3]" aria-hidden>
                  <CategoryIcon name={c.icon} className="size-7 sm:size-8" />
                </span>
              )}
            </span>
            <div className="relative min-w-0 flex-1 py-0.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 id={`cat-${c.slug}`} className="display flex items-center gap-1.5 text-base leading-tight text-ink sm:gap-2 sm:text-lg md:text-xl">
                    <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand sm:size-7" aria-hidden>
                      <CategoryIcon name={c.icon} className="size-3.5 sm:size-4" />
                    </span>
                    <span className="truncate">{c.name}</span>
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground sm:text-sm">{c.blurb}</p>
                </div>
                <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-brand sm:size-5" aria-hidden />
              </div>
              <p className="mt-1.5 text-xs font-extrabold text-brand sm:mt-2 sm:text-sm">{c.priceLine}</p>
              {c.marketNote ? (
                <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground sm:mt-1 sm:line-clamp-none sm:text-xs">{c.marketNote}</p>
              ) : c.pills.length ? (
                <ul className="relative z-20 mt-1.5 flex flex-wrap gap-1 sm:mt-2 sm:gap-1.5">
                  {c.pills.map((o) => (
                    <li key={o.id} className="max-w-full">
                      <Link href={o.href} className="inline-flex max-w-full flex-wrap items-center gap-x-1 rounded-full bg-canvas px-2 py-0.5 text-[11px] font-bold text-ink ring-1 ring-transparent transition hover:ring-brand/40 sm:px-2.5 sm:py-1 sm:text-xs">
                        <span>{o.name}</span>
                        <span className="font-semibold whitespace-nowrap text-muted-foreground">{o.priceText}</span>
                      </Link>
                    </li>
                  ))}
                  {c.moreCount > 0 ? (
                    <li>
                      <Link href={c.href} className="inline-flex items-center rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand sm:px-2.5 sm:py-1 sm:text-xs">
                        {bn ? `+ আরও ${num(c.moreCount, locale)}টা · সব দেখুন` : `+ ${c.moreCount} more · see all`}
                      </Link>
                    </li>
                  ) : null}
                </ul>
              ) : null}
            </div>
            <Link href={c.href} className="absolute inset-0 z-10 rounded-[inherit]" aria-label={c.name} />
          </article>
        ))}
      </div>
    </div>
  )
}
