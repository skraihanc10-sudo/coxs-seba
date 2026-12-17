import Link from "next/link"
import { ArrowRight } from "lucide-react"
import type { Locale } from "@/lib/format"
import { num, taka } from "@/lib/format"
import { pick } from "@/lib/i18n"
import { getSettings } from "@/lib/settings"
import { shipDailyLimitFrom } from "@/lib/tickets"
import { db } from "@/lib/db"
import { CategoryIcon } from "@/components/category-icon"

type Cat = { id: string; slug: string; name: string; nameBn: string; icon: string; image: string; flow: string }

const min = (xs: number[]) => (xs.length ? Math.min(...xs) : 0)

/**
 * Featured flagship ship banner on the home page (ST Nijhum Dwip Cruise).
 * Car & bike rental, Resort & hotel booking, and Shop live inside the "Our Services" grid below.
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
  const perPerson = shipOffers.filter((o) => o.pricing === "PER_PERSON" && o.price > 0).map((o) => o.price)
  const oneWay = shipOffers.filter((o) => o.slug.includes("oneway") && o.pricing === "PER_PERSON" && o.price > 0).map((o) => o.price)
  const roundTrip = shipOffers.filter((o) => o.slug.includes("round") && o.pricing === "PER_PERSON" && o.price > 0).map((o) => o.price)
  const priceLine =
    oneWay.length && roundTrip.length
      ? pick(locale, `একমুখী ${taka(min(oneWay), locale)} · আসা-যাওয়া ${taka(min(roundTrip), locale)} থেকে`, `one-way ${taka(min(oneWay), locale)} · round trip from ${taka(min(roundTrip), locale)}`)
      : perPerson.length
        ? pick(locale, `${taka(min(perPerson), locale)}/জন থেকে · ই-টিকিট`, `from ${taka(min(perPerson), locale)}/person · e-ticket`)
        : pick(locale, "টিকিট ও দাম দেখুন", "See tickets and prices")

  const title = bn ? "ST Nijhum Dwip Cruise · শিপ টিকিট" : "ST Nijhum Dwip Cruise"
  const fact = pick(locale, `প্রতি তারিখে ${num(shipLimit, locale)} সিট · ৬ ক্লাস`, `${shipLimit} seats / date · 6 classes`)
  const cta = pick(locale, "টিকিট বুক করুন", "Book tickets")

  return (
    <div data-tiles="1">
      <Link
        href={`/services/${ship.slug}`}
        className="tile group min-h-64 w-full md:min-h-[21rem]"
        aria-label={`${title} · ${fact}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {ship.image ? <img src={ship.image} alt="ST Nijhum Dwip Cruise" loading="eager" decoding="async" /> : null}
        <span className="tile-shade" aria-hidden />
        <span className="absolute top-3 left-3 flex items-center gap-1.5 md:top-5 md:left-5">
          <span className="glass inline-flex h-7 items-center rounded-full px-3 text-[11px] font-extrabold md:text-xs">{fact}</span>
        </span>
        <span className="absolute inset-x-0 bottom-0 flex flex-col gap-2.5 p-4 md:flex-row md:items-end md:justify-between md:p-7">
          <span className="min-w-0">
            <span className="glass inline-grid size-9 place-items-center rounded-xl md:size-10" aria-hidden>
              <CategoryIcon name={ship.icon} className="size-4 md:size-5" />
            </span>
            <span className="display mt-2 block text-2xl leading-tight md:text-4xl">{title}</span>
            <span className="mt-1 block text-sm font-bold text-white/90 md:text-base">{priceLine}</span>
          </span>
          <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-ink shadow-md transition group-hover:bg-brand-soft group-hover:text-brand">
            {cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </span>
      </Link>
    </div>
  )
}
