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
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label={bn ? "সেবার বিভাগ" : "Service sections"}>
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

      <div className="space-y-3">
        {shown.map((c) => (
          <article key={c.id} className="card card-lift group relative flex gap-3 overflow-hidden p-3 md:gap-5 md:p-4" aria-labelledby={`cat-${c.slug}`}>
            <span className="relative block w-32 shrink-0 self-start overflow-hidden rounded-xl bg-brand-soft sm:w-44 md:w-56">
              {c.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image} alt="" loading="lazy" decoding="async" className="aspect-[5/3] w-full object-cover transition duration-500 group-hover:scale-105" />
              ) : (
                <span className="grid aspect-[5/3] w-full place-items-center text-brand" aria-hidden>
                  <CategoryIcon name={c.icon} className="size-8" />
                </span>
              )}
            </span>
            <div className="relative min-w-0 flex-1 py-0.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 id={`cat-${c.slug}`} className="display flex items-center gap-2 text-lg leading-tight text-ink md:text-xl">
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand" aria-hidden>
                      <CategoryIcon name={c.icon} className="size-4" />
                    </span>
                    <span className="truncate">{c.name}</span>
                  </h2>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.blurb}</p>
                </div>
                <ChevronRight className="mt-1 hidden size-5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-brand sm:block" aria-hidden />
              </div>
              <p className="mt-2 text-sm font-extrabold text-brand">{c.priceLine}</p>
              {c.marketNote ? (
                <p className="mt-1 text-xs text-muted-foreground">{c.marketNote}</p>
              ) : c.pills.length ? (
                <ul className="relative z-20 mt-2 flex flex-wrap gap-1.5">
                  {c.pills.map((o) => (
                    <li key={o.id} className="max-w-full">
                      <Link href={o.href} className="inline-flex max-w-full flex-wrap items-center gap-x-1 rounded-full bg-canvas px-2.5 py-1 text-xs font-bold text-ink ring-1 ring-transparent transition hover:ring-brand/40">
                        <span>{o.name}</span>
                        <span className="font-semibold whitespace-nowrap text-muted-foreground">{o.priceText}</span>
                      </Link>
                    </li>
                  ))}
                  {c.moreCount > 0 ? (
                    <li>
                      <Link href={c.href} className="inline-flex items-center rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">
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
