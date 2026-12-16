"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { BadgeCheck, CalendarDays, ShieldCheck, Ship, Users } from "lucide-react"
import { formatDay, num, taka, type Locale } from "@/lib/format"
import { unitLabel } from "@/lib/pricing"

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
}: {
  locale: Locale
  categorySlug: string
  shipImage: string
  dailyLimit: number
  days: string[]
  slotsByDate: Record<string, ShipDateSlot>
  offerings: ShipOfferingItem[]
  initialDate?: string
}) {
  const bn = locale === "bn"
  const T = (b: string, e: string) => (bn ? b : e)
  const defaultDate = useMemo(() => {
    if (initialDate && days.includes(initialDate)) return initialDate
    const firstOpen = days.find((d) => (slotsByDate[d]?.left ?? dailyLimit) > 0)
    return firstOpen ?? days[0] ?? ""
  }, [initialDate, days, slotsByDate, dailyLimit])

  const [selectedDate, setSelectedDate] = useState(defaultDate)
  const slot = slotsByDate[selectedDate] ?? { limit: dailyLimit, booked: 0, left: dailyLimit, bySlug: {} }
  const pct = Math.max(0, Math.min(100, Math.round((slot.left / Math.max(1, slot.limit)) * 100)))

  const groups = useMemo(() => {
    const map = new Map<string, ShipOfferingItem[]>()
    for (const o of offerings) {
      const title = (bn ? o.nameBn : o.name).split(" · ")[0]
      const list = map.get(title) ?? []
      list.push(o)
      map.set(title, list)
    }
    return Array.from(map.entries())
  }, [offerings, bn])

  return (
    <div className="space-y-4">
      {/* Official Real Ship Showcase Card */}
      <section className="card grid items-center overflow-hidden md:grid-cols-[1.18fr_1fr]">
        <div className="relative h-full min-h-56 overflow-hidden bg-navy">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={shipImage}
            alt="ST Nijhum Dwip Cruise"
            className="h-full max-h-72 w-full object-cover md:max-h-none"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#06152e]/85 via-[#06152e]/30 to-transparent px-4 pt-10 pb-3 text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold backdrop-blur-md ring-1 ring-white/25">
              <Ship className="size-3.5 text-cyan" aria-hidden /> ST Nijhum Dwip Cruise
            </span>
          </div>
        </div>
        <div className="space-y-2.5 p-4 md:p-6">
          <span className="pill inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800">
            <BadgeCheck className="size-3.5" aria-hidden /> {T("অফিশিয়াল শিপ পার্টনার · ট্যুরিস্ট সিজন ২০২৬–২০২৭", "Official Ship Partner · Tourist Season 2026–2027")}
          </span>
          <h2 className="display text-xl font-extrabold text-ink md:text-2xl">
            {T("এসটি নিঝুম দ্বীপ ক্রুজ (ST Nijhum Dwip Cruise)", "ST Nijhum Dwip Cruise")}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {T(
              `রুট: কক্সবাজার (নুনিয়ারছড়া ঘাট) – সেন্ট মার্টিন – কক্সবাজার। HANDYO-তে প্রতি তারিখে ${num(dailyLimit, locale)}টি সিটের লাইভ স্লট বরাদ্দ আছে — বুকিং হলেই সিট সংখ্যা অটোমেটিক কমে যায়।`,
              `Route: Cox's Bazar (Nuniarchhara jetty) – Saint Martin – Cox's Bazar. ${dailyLimit} live website seats are allocated per date — every confirmed booking updates availability instantly.`,
            )}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1 text-xs font-bold">
            <span className="pill bg-brand-soft text-brand">
              <Users className="mr-1 inline size-3.5" aria-hidden /> {T(`প্রতি তারিখে ${num(dailyLimit, locale)} সিট`, `${dailyLimit} seats / date`)}
            </span>
            <span className="pill bg-canvas text-ink">
              <ShieldCheck className="mr-1 inline size-3.5 text-emerald-600" aria-hidden /> {T("১০০% এসি সিট ও ভিভিআইপি রুম", "100% AC Seats & VVIP Rooms")}
            </span>
            <span className="pill bg-canvas text-ink">{T("সকাল ৭:০০ ছাড়ে", "Departs 7:00 AM")}</span>
          </div>
        </div>
      </section>

      {/* Live Date-Based Seat Slot Picker (100 seats/date) */}
      <section className="card p-4 md:p-5" aria-label={T("তারিখ অনুযায়ী সিট স্লট", "Seat slots by date")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
              <CalendarDays className="size-4 text-brand" aria-hidden /> {T("যাত্রার তারিখ বেছে নিন", "Pick your travel date")}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {T(
                `প্রতিটি তারিখে ${num(dailyLimit, locale)}টি সিট স্লট · বুকিং হলে অটোমেটিক কমে`,
                `${dailyLimit} seat slots per date · live availability updates on every booking`,
              )}
            </p>
          </div>
          <span
            className={`pill text-xs font-extrabold ${
              slot.left <= 0
                ? "bg-rose-100 text-rose-700"
                : slot.left <= 20
                  ? "bg-amber-100 text-amber-800"
                  : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {formatDay(selectedDate, locale)} ·{" "}
            {slot.left <= 0
              ? T("সব সিট শেষ", "Sold out")
              : T(`${num(slot.left, locale)} / ${num(slot.limit, locale)} সিট খালি`, `${slot.left} / ${slot.limit} seats left`)}
          </span>
        </div>

        {/* Live Capacity Bar */}
        <div className="mt-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-line/70">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                slot.left <= 0 ? "bg-rose-500" : slot.left <= 20 ? "bg-amber-500" : "bg-emerald-500"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
            <span>{T(`বুক হয়েছে: ${num(slot.booked, locale)}টি`, `Booked: ${slot.booked}`)}</span>
            <span>{T(`খালি আছে: ${num(slot.left, locale)}টি`, `Available: ${slot.left}`)}</span>
          </div>
        </div>

        {/* Horizontally Scrollable 30-Day Date Chips */}
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1.5">
          {days.map((d) => {
            const ds = slotsByDate[d] ?? { limit: dailyLimit, booked: 0, left: dailyLimit, bySlug: {} }
            const on = d === selectedDate
            const soldOut = ds.left <= 0
            return (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDate(d)}
                aria-pressed={on}
                className={`flex shrink-0 flex-col items-center rounded-2xl border px-3.5 py-2 text-center transition ${
                  on
                    ? "border-brand bg-brand text-white shadow-sm"
                    : soldOut
                      ? "border-line bg-canvas/70 text-muted-foreground opacity-65 hover:border-line"
                      : "border-line bg-paper text-ink hover:border-brand/50 hover:bg-brand-soft/40"
                }`}
              >
                <span className="text-xs font-extrabold whitespace-nowrap">{formatDay(d, locale)}</span>
                <span
                  className={`mt-0.5 text-[11px] font-bold whitespace-nowrap ${
                    on
                      ? "text-white/90"
                      : soldOut
                        ? "text-rose-600"
                        : ds.left <= 20
                          ? "text-amber-700"
                          : "text-emerald-700"
                  }`}
                >
                  {soldOut ? T("সিট শেষ", "Full") : T(`${num(ds.left, locale)} সিট`, `${ds.left} left`)}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Price Lists (Round Trip & One Way Trip) synced to selectedDate */}
      {groups.map(([shipGroup, items]) => (
        <section key={shipGroup} className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-navy px-4 py-2.5 text-white">
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <Ship className="size-4 text-cyan" aria-hidden /> {shipGroup}
            </h2>
            <span className="text-[11px] font-bold text-white/80">
              {formatDay(selectedDate, locale)} · {slot.left <= 0 ? T("সিট শেষ", "Sold out") : T(`${num(slot.left, locale)} সিট বাকি`, `${slot.left} seats left`)}
            </span>
          </div>
          <ul className="divide-y divide-line">
            {items.map((o) => {
              const bookedThisClass = slot.bySlug[o.slug] ?? 0
              const classLeft = o.paused ? 0 : Math.max(0, Math.min(slot.left, o.classCap - bookedThisClass))
              const out = o.paused || classLeft <= 0
              const label = (bn ? o.nameBn : o.name).split(" · ").slice(1).join(" · ") || (bn ? o.nameBn : o.name)
              const isRoom = o.pricing === "PER_ROOM"
              return (
                <li
                  key={o.id}
                  className={`grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-4 py-3 sm:grid-cols-[1fr_auto_auto_auto] ${out ? "opacity-60" : ""}`}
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
                      href={`/book/${categorySlug}/${o.slug}?date=${encodeURIComponent(selectedDate)}`}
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
      ))}
    </div>
  )
}
