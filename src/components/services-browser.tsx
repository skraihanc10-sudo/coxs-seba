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
  href: string
  group: "travel" | "home" | "shop"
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
        <div className="-mx-3 mb-2.5 flex gap-1.5 overflow-x-auto px-3 pb-1 sm:mx-0 sm:mb-4 sm:flex-wrap sm:gap-2 sm:px-0" role="tablist" aria-label={bn ? "সেবার বিভাগ" : "Service sections"}>
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className="chip shrink-0 gap-1"
              data-on={tab === t.id}
            >
              <span>{t.label}</span>
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums sm:text-[11px] ${tab === t.id ? "bg-white/20 text-white" : "bg-canvas text-muted-foreground"}`}>
                {num(t.count, locale)}
              </span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="grid gap-2 md:grid-cols-2 md:gap-3">
        {shown.map((c) => (
          <Link key={c.id} href={c.href} className="card card-lift group flex items-center gap-2.5 overflow-hidden p-2 md:gap-4 md:p-3.5" aria-labelledby={`cat-${c.slug}`}>
            <span className="relative block w-[4.6rem] shrink-0 overflow-hidden rounded-xl bg-brand-soft sm:w-32 md:w-36">
              {c.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" />
              ) : (
                <span className="grid aspect-[4/3] w-full place-items-center text-brand" aria-hidden>
                  <CategoryIcon name={c.icon} className="size-6 sm:size-7" />
                </span>
              )}
            </span>
            <div className="min-w-0 flex-1">
              <h2 id={`cat-${c.slug}`} className="display flex items-center gap-1.5 text-[0.98rem] font-extrabold leading-tight text-ink transition-colors group-hover:text-brand sm:gap-2 sm:text-base md:text-lg">
                <span className="grid size-5 shrink-0 place-items-center rounded-md bg-brand-soft text-brand sm:size-6 sm:rounded-lg" aria-hidden>
                  <CategoryIcon name={c.icon} className="size-3 sm:size-3.5" />
                </span>
                <span className="truncate">{c.name}</span>
              </h2>
              <p className="mt-0.5 line-clamp-1 text-[0.82rem] text-muted-foreground sm:mt-1 sm:line-clamp-2 sm:text-xs">{c.blurb}</p>
              <p className="mt-1 text-[0.82rem] font-extrabold text-brand sm:mt-1.5 sm:text-sm">{c.priceLine}</p>
            </div>
            <ChevronRight className="mr-0.5 size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-brand sm:size-5" aria-hidden />
          </Link>
        ))}
      </div>
    </div>
  )
}
