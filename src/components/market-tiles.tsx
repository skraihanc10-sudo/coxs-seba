import Link from "next/link"
import { ArrowRight } from "lucide-react"
import type { Locale } from "@/lib/format"
import { num, taka, upcomingDays } from "@/lib/format"
import { pick } from "@/lib/i18n"
import { getSettings } from "@/lib/settings"
import { SHIP_BOOKING_DAYS, shipDailyLimitFrom } from "@/lib/tickets"
import { db } from "@/lib/db"
import { CategoryIcon } from "@/components/category-icon"
import { HomeShipQuickSearch } from "@/components/ship-route-date-box"

type Cat = { id: string; slug: string; name: string; nameBn: string; icon: string; image: string; flow: string }

const min = (xs: number[]) => (xs.length ? Math.min(...xs) : 0)

/**
 * Featured flagship ship card on the home page (ST Nijhum Dwip Cruise)
 * with the floating white Route + Going Date / Return Date search box.
 */
export async function MarketTiles({ locale, categories }: { locale: Locale; shopId?: string; categories: Cat[] }) {
  const bn = locale === "bn"
  const ship = categories.find((c) => c.slug === "saint-martin-ship")
  if (!ship) return null

  const [shipOffers, shipSettings] = await Promise.all([
    db.serviceOffering.findMany({ where: { categoryId: ship.id, active: true }, orderBy: { sort: "asc" }, select: { slug: true, name: true, nameBn: true, price: true, pricing: true } }),
    getSettings("shop_coxs_sadar"),
  ])

  const shipLimit = shipDailyLimitFrom(shipSettings)
  const days = upcomingDays(SHIP_BOOKING_DAYS)
  const minDate = days[0] ?? ""
  const maxDate = days[days.length - 1] ?? minDate
  const defaultGoing = days[1] ?? minDate
  const defaultReturn = days[2] ?? defaultGoing

  const perPerson = shipOffers.filter((o) => o.pricing === "PER_PERSON" && o.price > 0).map((o) => o.price)
  const roundTrip = shipOffers.filter((o) => (o.slug.includes("round") || o.slug.includes("standing")) && o.pricing === "PER_PERSON" && o.price > 0).map((o) => o.price)
  const oneWay = shipOffers.filter((o) => o.slug.includes("oneway") && o.pricing === "PER_PERSON" && o.price > 0).map((o) => o.price)
  const bestRound = roundTrip.length ? min(roundTrip) : min(perPerson)
  const bestOneWay = oneWay.length ? min(oneWay) : 0
  const roundClassCount = shipOffers.filter((o) => o.slug.includes("round") || o.slug.includes("standing")).length || shipOffers.length
  const priceLine =
    bestOneWay && bestRound
      ? pick(
          locale,
          `একমুখী ${taka(bestOneWay, locale)} · আসা-যাওয়া ${taka(bestRound, locale)} থেকে (স্ট্যান্ডিং সহ)`,
          `One Way from ${taka(bestOneWay, locale)} · Round Trip from ${taka(bestRound, locale)} (incl. Standing)`,
        )
      : bestRound
        ? pick(locale, `আসা-যাওয়া ${taka(bestRound, locale)}/জন থেকে · কাউন্টার টিকিট`, `Round trip from ${taka(bestRound, locale)}/person · counter pickup`)
        : pick(locale, "টিকিট ও দাম দেখুন", "See tickets and prices")

  const title = bn ? "ST Nijhum Dwip Cruise · শিপ টিকিট" : "ST Nijhum Dwip Cruise"
  const fact = pick(
    locale,
    `প্রতি তারিখে ${num(shipLimit, locale)} সিট · ${num(roundClassCount, locale)} ক্লাস · আসা-যাওয়া ও একমুখী`,
    `${shipLimit} seats / date · ${roundClassCount} classes · Round Trip & One Way`,
  )

  return (
    <div data-tiles="1" className="relative overflow-hidden rounded-2xl bg-navy text-white shadow-[0_22px_55px_rgba(6,21,46,0.22)] md:rounded-[2rem]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {ship.image ? <img src={ship.image} alt="ST Nijhum Dwip Cruise" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" /> : null}
      <span className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(6,21,46,0.35)_0%,rgba(6,21,46,0.58)_55%,rgba(6,21,46,0.88)_100%)]" aria-hidden />

      <div className="relative grid gap-3 p-3.5 md:grid-cols-[1.05fr_0.95fr] md:items-end md:gap-6 md:p-7">
        <div className="space-y-1.5 md:space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
            <span className="glass inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[10px] font-extrabold text-white md:h-7 md:gap-1.5 md:px-3 md:text-xs">
              <CategoryIcon name={ship.icon} className="size-3 text-cyan md:size-3.5" /> {fact}
            </span>
          </div>
          <h3 className="display text-lg leading-tight text-white md:text-4xl">{title}</h3>
          <p className="text-xs font-bold text-white/90 md:text-base">{priceLine}</p>
          <Link
            href={`/services/${ship.slug}`}
            className="glass inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-white hover:text-ink md:gap-1.5 md:px-4 md:py-2 md:text-xs"
          >
            {pick(locale, "সব ক্লাস ও ভাড়া দেখুন", "View all classes & fares")} <ArrowRight className="size-3 md:size-3.5" aria-hidden />
          </Link>
        </div>

        <HomeShipQuickSearch
          locale={locale}
          defaultGoing={defaultGoing}
          defaultReturn={defaultReturn}
          minDate={minDate}
          maxDate={maxDate}
          dailyLimit={shipLimit}
        />
      </div>
    </div>
  )
}
