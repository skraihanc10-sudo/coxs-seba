"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { BadgeCheck, ShieldCheck, Ship, Users } from "lucide-react"
import { formatDay, num, taka, type Locale } from "@/lib/format"
import { unitLabel } from "@/lib/pricing"
import { addDaysIso, ShipRouteDateBox, type ShipTripType } from "./ship-route-date-box"

export type ShipOfferingItem = {
  id: string
  slug: string
  name: string
  nameBn: string
  detail: string
  detailBn: string
  pricing: string
  price: number
  classCap: number
  paused: boolean
}

export type ShipDateSlot = {
  limit: number
  booked: number
  left: number
  bySlug: Record<string, number>
}

export function ShipTicketSection({
  locale,
  categorySlug,
  shipImage,
  dailyLimit,
  days,
  slotsByDate,
  offerings,
  initialDate,
  initialReturnDate,
  initialTrip,
}: {
  locale: Locale
  categorySlug: string
  shipImage: string
  dailyLimit: number
  days: string[]
  slotsByDate: Record<string, ShipDateSlot>
  offerings: ShipOfferingItem[]
  initialDate?: string
  initialReturnDate?: string
  initialTrip?: string
}) {
  const bn = locale === "bn"
  const T = (b: string, e: string) => (bn ? b : e)
  const minDate = days[0] ?? ""
  const maxDate = days[days.length - 1] ?? minDate

  const defaultGoing = useMemo(() => {
    if (initialDate && days.includes(initialDate)) return initialDate
    const tomorrow = days[1] ?? days[0] ?? ""
    if (tomorrow && (slotsByDate[tomorrow]?.left ?? dailyLimit) > 0) return tomorrow
    return days.find((d) => (slotsByDate[d]?.left ?? dailyLimit) > 0) ?? minDate
  }, [initialDate, days, slotsByDate, dailyLimit, minDate])

  const defaultReturn = useMemo(() => {
    if (initialReturnDate && days.includes(initialReturnDate) && initialReturnDate >= defaultGoing) return initialReturnDate
    return addDaysIso(defaultGoing, 1, maxDate)
  }, [initialReturnDate, days, defaultGoing, maxDate])

  const [trip, setTrip] = useState<ShipTripType>(initialTrip === "oneway" ? "oneway" : "round")
  const [goingDate, setGoingDate] = useState(defaultGoing)
  const [returnDate, setReturnDate] = useState(defaultReturn)

  const goingSlot = slotsByDate[goingDate] ?? { limit: dailyLimit, booked: 0, left: dailyLimit, bySlug: {} }
  const returnSlot = slotsByDate[returnDate] ?? { limit: dailyLimit, booked: 0, left: dailyLimit, bySlug: {} }
  const isRound = trip === "round"

  const visibleOfferings = useMemo(() => {
    return offerings.filter((o) => (isRound ? o.slug.includes("round") : o.slug.includes("oneway")))
  }, [offerings, isRound])

  const effectiveDayLeft = isRound && returnDate && returnDate !== goingDate ? Math.min(goingSlot.left, returnSlot.left) : goingSlot.left

  return (
    <div className="space-y-4">
      {/* Official Ship Hero Showcase with Floating White Route + Going/Return Date Box */}
      <section className="relative overflow-hidden rounded-[2rem] bg-navy text-white shadow-[0_22px_55px_rgba(6,21,46,0.22)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shipImage} alt="ST Nijhum Dwip Cruise" className="absolute inset-0 h-full w-full object-cover" />
        <span className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(6,21,46,0.38)_0%,rgba(6,21,46,0.62)_52%,rgba(6,21,46,0.9)_100%)]" aria-hidden />

        <div className="relative grid gap-5 p-4 md:grid-cols-[1.05fr_0.95fr] md:items-end md:p-7">
          <div className="space-y-2.5">
            <span className="pill inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-300/40 backdrop-blur-md">
              <BadgeCheck className="size-3.5" aria-hidden /> {T("অফিশিয়াল শিপ পার্টনার · ট্যুরিস্ট সিজন ২০২৬–২০২৭", "Official Ship Partner · Tourist Season 2026–2027")}
            </span>
            <h2 className="display text-2xl leading-tight text-white md:text-3xl">
              {T("এসটি নিঝুম দ্বীপ ক্রুজ (ST Nijhum Dwip Cruise)", "ST Nijhum Dwip Cruise")}
            </h2>
            <p className="text-sm leading-relaxed text-white/85">
              {T(
                `রুট: কক্সবাজার (নুনিয়ারছড়া ঘাট) – সেন্ট মার্টিন – কক্সবাজার। প্রতি তারিখে ${num(dailyLimit, locale)}টি সিটের লাইভ স্লট — বুকিং হলেই অটোমেটিক কমে যায়।`,
                `Route: Cox's Bazar (Nuniarchhara jetty) – Saint Martin – Cox's Bazar. ${dailyLimit} live website seats per date — updates instantly on booking.`,
              )}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5 text-xs font-bold">
              <span className="glass inline-flex items-center gap-1 rounded-full px-3 py-1 text-white">
                <Users className="size-3.5 text-cyan" aria-hidden /> {T(`প্রতি তারিখে ${num(dailyLimit, locale)} সিট`, `${dailyLimit} seats / date`)}
              </span>
              <span className="glass inline-flex items-center gap-1 rounded-full px-3 py-1 text-white">
                <ShieldCheck className="size-3.5 text-emerald-300" aria-hidden /> {T("১০০% এসি সিট ও ভিভিআইপি রুম", "100% AC Seats & VVIP Rooms")}
              </span>
              <span className="glass inline-flex items-center gap-1 rounded-full px-3 py-1 text-white">
                {T("সকাল ৭:০০ ছাড়ে", "Departs 7:00 AM")}
              </span>
            </div>
          </div>

          <ShipRouteDateBox
            locale={locale}
            trip={trip}
            onTripChange={setTrip}
            goingDate={goingDate}
            returnDate={returnDate}
            minDate={minDate}
            maxDate={maxDate}
            onGoingDateChange={setGoingDate}
            onReturnDateChange={setReturnDate}
            goingLeft={goingSlot.left}
            returnLeft={returnSlot.left}
            dailyLimit={dailyLimit}
            showTripToggle
          />
        </div>
      </section>

      {/* Live Fare Table synced to Trip Type + Going Date (+ Return Date) */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-navy px-4 py-3 text-white">
          <h2 className="flex items-center gap-2 text-sm font-extrabold">
            <Ship className="size-4 text-cyan" aria-hidden />{" "}
            {isRound
              ? T("এসটি নিঝুম দ্বীপ ক্রুজ (আসা-যাওয়া)", "ST Nijhum Dwip Cruise (Round Trip)")
              : T("এসটি নিঝুম দ্বীপ ক্রুজ (একমুখী)", "ST Nijhum Dwip Cruise (One Way)")}
          </h2>
          <span className="text-xs font-bold text-white/85">
            {formatDay(goingDate, locale)}
            {isRound && returnDate ? ` ⇄ ${formatDay(returnDate, locale)}` : ""} ·{" "}
            {effectiveDayLeft <= 0 ? T("সিট শেষ", "Sold out") : T(`${num(effectiveDayLeft, locale)} সিট খালি`, `${effectiveDayLeft} seats left`)}
          </span>
        </div>
        <ul className="divide-y divide-line">
          {visibleOfferings.map((o) => {
            const goingClassLeft = Math.max(0, o.classCap - (goingSlot.bySlug[o.slug] ?? 0))
            const returnClassLeft = isRound && returnDate && returnDate !== goingDate ? Math.max(0, o.classCap - (returnSlot.bySlug[o.slug] ?? 0)) : o.classCap
            const classLeft = o.paused ? 0 : Math.max(0, Math.min(effectiveDayLeft, goingClassLeft, returnClassLeft))
            const out = o.paused || classLeft <= 0
            const label = (bn ? o.nameBn : o.name).split(" · ").slice(1).join(" · ") || (bn ? o.nameBn : o.name)
            const isRoom = o.pricing === "PER_ROOM"
            const query = new URLSearchParams({ date: goingDate })
            if (isRound && returnDate) query.set("returnDate", returnDate)
            return (
              <li
                key={o.id}
                className={`grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-4 py-3.5 sm:grid-cols-[1fr_auto_auto_auto] ${out ? "opacity-60" : ""}`}
              >
                <div className="min-w-0">
                  <p className="font-extrabold text-ink">{label}</p>
                  <p className="text-xs text-muted-foreground">{bn ? o.detailBn : o.detail}</p>
                </div>
                <p className="text-right text-base font-extrabold text-ink sm:text-lg">
                  {taka(o.price, locale)}
                  <span className="text-[11px] font-semibold text-muted-foreground">/{unitLabel(o.pricing, locale)}</span>
                </p>
                <span
                  className={`pill col-start-1 w-fit sm:col-start-auto ${
                    out ? "bg-rose-100 text-rose-700" : classLeft <= 10 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {o.paused
                    ? T("সাময়িক বন্ধ", "Paused")
                    : out
                      ? T("সিট শেষ", "Sold out")
                      : isRoom
                        ? T(`${num(classLeft, locale)} রুম বাকি`, `${classLeft} rooms left`)
                        : T(`${num(classLeft, locale)} সিট বাকি`, `${classLeft} seats left`)}
                </span>
                {out ? (
                  <span className="btn-ghost col-start-2 h-9 px-3 text-xs opacity-70 sm:col-start-auto">
                    {T("অন্য তারিখ দেখুন", "Try another date")}
                  </span>
                ) : (
                  <Link
                    href={`/book/${categorySlug}/${o.slug}?${query.toString()}`}
                    className="btn-primary col-start-2 h-9 px-4 text-xs sm:col-start-auto"
                  >
                    {T("বুক করুন", "Book now")}
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
