"use client"

import { useState } from "react"
import Link from "next/link"
import { MapPin, Star, Users } from "lucide-react"
import type { Locale } from "@/lib/format"
import { taka } from "@/lib/format"

export type MarketVehicle = {
  id: string
  name: string
  typeId: string
  type: string
  cover: string | null
  seats: number
  detail: string
  specs: string[]
  pricePerHour: number
  pricePerDay: number
  pricePerHalfDay: number
  minHours: number
  owner: string | null
  rating: number | null
  /** Branch city when the vehicle belongs to a branch other than the one being browsed. */
  city: string | null
  href: string
  /** Vehicle detail page (gallery, specs, route packages). */
  detailHref: string
  routeCount: number
  /** Owner marked it unavailable: shown with a "stock out" badge, not bookable. */
  paused?: boolean
  /** Cheapest route package, for vehicles sold by route only. */
  fromRoute: number
}

export type MarketType = { id: string; name: string }

/**
 * The rent-a-car marketplace: every bike, car and jeep together in one grid,
 * with type chips to narrow it down. Clicking "Book" opens the wizard with
 * that exact vehicle picked.
 */
export function VehicleMarket({ locale, vehicles, types, fallback }: { locale: Locale; vehicles: MarketVehicle[]; types: MarketType[]; fallback: string | null }) {
  const bn = locale === "bn"
  const T = (b: string, e: string) => (bn ? b : e)
  const [typeId, setTypeId] = useState("")
  const used = types.filter((t) => vehicles.some((v) => v.typeId === t.id))
  const list = typeId ? vehicles.filter((v) => v.typeId === typeId) : vehicles

  return (
    <div>
      {used.length > 1 ? (
        <div className="-mx-3 mb-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:mb-4 sm:flex-wrap sm:px-0" role="tablist" aria-label={T("গাড়ির ধরন", "Vehicle type")}>
          <button type="button" role="tab" aria-selected={!typeId} onClick={() => setTypeId("")} className="chip shrink-0" data-on={!typeId}>{T("সব", "All")}</button>
          {used.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={typeId === t.id} onClick={() => setTypeId(t.id)} className="chip shrink-0" data-on={typeId === t.id}>{t.name}</button>
          ))}
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {list.map((v) => (
          <article key={v.id} className="card card-lift flex flex-col overflow-hidden p-2 sm:p-3">
            <Link href={v.detailHref} className="relative block aspect-[16/10] w-full overflow-hidden rounded-xl bg-canvas sm:rounded-2xl" aria-label={v.name}>
              {v.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={v.cover} alt={v.name} className="h-full w-full object-cover transition duration-500 hover:scale-105" loading="lazy" />
              ) : (
                <span className="grid h-full w-full place-items-center bg-[linear-gradient(135deg,#eaf1ff,#dbe7ff)] text-brand/60" aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {fallback ? <img src={fallback} alt="" className="h-full w-full object-cover opacity-30 blur-[1px]" loading="lazy" /> : null}
                  <span className="absolute rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-ink sm:px-3 sm:py-1 sm:text-xs">{T("ছবি শিগগির", "Photo coming")}</span>
                </span>
              )}
              <span className="absolute top-2 left-2 rounded-full bg-black/70 px-2.5 py-0.5 text-[10.5px] font-bold text-white sm:top-3 sm:left-3 sm:px-3 sm:py-1 sm:text-xs">{v.type}</span>
              {v.paused ? <span className="absolute inset-x-2.5 bottom-2.5 rounded-full bg-rose-600/95 px-2.5 py-1 text-center text-[11px] font-extrabold text-white shadow sm:inset-x-3 sm:bottom-3 sm:px-3 sm:py-1.5 sm:text-xs">{T("এখন খালি নেই · স্টক আউট", "Not available · stock out")}</span> : null}
              {v.city ? <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-ink sm:top-3 sm:right-3 sm:px-2.5 sm:py-1 sm:text-[11px]"><MapPin className="size-3" aria-hidden /> {v.city}</span> : null}
            </Link>
            <div className="flex flex-1 flex-col gap-1.5 px-1 pt-2.5 pb-0.5 sm:gap-2 sm:pt-4 sm:pb-1">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[0.98rem] font-extrabold leading-tight text-ink sm:text-lg"><Link href={v.detailHref} className="hover:text-brand">{v.name}</Link></h3>
                {v.rating != null ? <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-amber-600"><Star className="size-3.5 fill-current" aria-hidden /> {v.rating.toFixed(1)}</span> : null}
              </div>
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                {v.pricePerDay ? (
                  <span className="text-lg font-extrabold text-brand sm:text-2xl">{taka(v.pricePerDay, locale)}<span className="ml-1 text-[11px] font-semibold text-muted-foreground sm:text-xs">/{T("দিন", "day")}</span></span>
                ) : v.pricePerHour ? (
                  <span className="text-lg font-extrabold text-brand sm:text-2xl">{taka(v.pricePerHour, locale)}<span className="ml-1 text-[11px] font-semibold text-muted-foreground sm:text-xs">/{T("ঘণ্টা", "hr")}</span></span>
                ) : v.pricePerHalfDay ? (
                  <span className="text-lg font-extrabold text-brand sm:text-2xl">{taka(v.pricePerHalfDay, locale)}<span className="ml-1 text-[11px] font-semibold text-muted-foreground sm:text-xs">/{T("হাফ-ডে", "half-day")}</span></span>
                ) : (
                  <span className="text-lg font-extrabold text-brand sm:text-2xl"><span className="mr-1 text-[11px] font-semibold text-muted-foreground sm:text-xs">{T("রুট", "routes from")}</span>{taka(v.fromRoute, locale)}<span className="ml-1 text-[11px] font-semibold text-muted-foreground sm:text-xs">{T("থেকে", "")}</span></span>
                )}
                {v.pricePerDay && v.pricePerHour ? <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-bold text-ink sm:px-2.5 sm:py-1 sm:text-xs">{taka(v.pricePerHour, locale)} <span className="font-semibold text-muted-foreground">/{T("ঘণ্টা", "hr")}</span></span> : null}
              </div>
              <p className="hidden text-xs font-semibold text-muted-foreground sm:block">
                {v.pricePerHalfDay && (v.pricePerDay || v.pricePerHour) ? <>{taka(v.pricePerHalfDay, locale)} /{T("হাফ-ডে (৬ ঘণ্টা)", "half-day (6 hrs)")}</> : null}
                {v.pricePerHalfDay && (v.pricePerDay || v.pricePerHour) && v.pricePerHour ? " · " : null}
                {v.pricePerHour ? T(`কমপক্ষে ${v.minHours} ঘণ্টা`, `min ${v.minHours} hrs`) : null}
              </p>
              {v.detail ? <p className="hidden text-sm text-muted-foreground sm:line-clamp-2 sm:block">{v.detail}</p> : null}
              <div className="flex flex-wrap gap-1 text-[10.5px] font-bold text-ink sm:gap-1.5 sm:text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2 py-0.5 sm:px-2.5 sm:py-1"><Users className="size-3" aria-hidden /> {T(`${v.seats} সিট`, `${v.seats} seats`)}</span>
                {v.specs.slice(0, 1).map((s) => <span key={s} className="rounded-full bg-canvas px-2 py-0.5 sm:px-2.5 sm:py-1">{s}</span>)}
                {v.specs.slice(1).map((s) => <span key={s} className="hidden rounded-full bg-canvas px-2.5 py-1 sm:inline-flex">{s}</span>)}
              </div>
              <p className="text-[10.5px] text-muted-foreground sm:text-[11px]">
                {v.owner ? T(`পার্টনার: ${v.owner}`, `Partner: ${v.owner}`) : T("HANDYO-র নিজের গাড়ি", "HANDYO fleet")}
                {v.routeCount ? <> · <Link href={v.detailHref} className="font-bold text-brand">{T(`${v.routeCount}টা রুট প্যাকেজ →`, `${v.routeCount} route package${v.routeCount > 1 ? "s" : ""} →`)}</Link></> : null}
              </p>
              {v.paused ? (
                <span className="btn-ghost mt-1.5 h-9 w-full justify-center text-xs font-extrabold opacity-70 sm:mt-2 sm:h-11 sm:text-sm">{T("স্টক আউট · শিগগির আবার", "Stock out · back soon")}</span>
              ) : (
                <Link href={v.routeCount && !v.pricePerHour && !v.pricePerDay && !v.pricePerHalfDay ? v.detailHref : v.href} className="btn-soft mt-1.5 h-9 w-full justify-center text-xs font-extrabold ring-1 ring-brand/30 sm:mt-2 sm:h-11 sm:text-sm">{T(`${v.name} বুক করুন`, `Book ${v.name}`)}</Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
