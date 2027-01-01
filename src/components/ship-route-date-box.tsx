"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, ArrowRightLeft, Calendar } from "lucide-react"
import { num, type Locale } from "@/lib/format"
import type { ShipRouteDir, ShipTripType } from "@/lib/ship-meta"

function formatSlashDate(iso: string) {
  const [y, m, d] = iso.split("-")
  if (!y || !m || !d) return iso
  return `${m}/${d}/${y}`
}

export function addDaysIso(iso: string, delta: number, maxIso?: string) {
  const base = new Date(`${iso}T00:00:00Z`)
  if (Number.isNaN(base.getTime())) return iso
  base.setUTCDate(base.getUTCDate() + delta)
  const next = base.toISOString().slice(0, 10)
  if (maxIso && next > maxIso) return maxIso
  return next
}

export type { ShipTripType, ShipRouteDir }

type BaseProps = {
  locale: Locale
  trip: ShipTripType
  onTripChange?: (t: ShipTripType) => void
  routeDir?: ShipRouteDir
  onRouteDirChange?: (dir: ShipRouteDir) => void
  goingDate: string
  returnDate: string
  minDate: string
  maxDate: string
  onGoingDateChange: (d: string) => void
  onReturnDateChange?: (d: string) => void
  /** Optional live seat summary shown cleanly inside the bottom of the white card. */
  goingLeft?: number
  returnLeft?: number
  dailyLimit?: number
  /** Show compact Round Trip / One Way switcher inside the card. */
  showTripToggle?: boolean
  /** Optional CTA button (used on Home page quick search). */
  ctaLabel?: string
  onSubmit?: () => void
  className?: string
}

/**
 * Clean white rounded Route + Going Date / Return Date booking widget
 * synced to ST Nijhum Dwip Cruise's Round Trip & One Way booking flow inside HANDYO's theme.
 */
export function ShipRouteDateBox({
  locale,
  trip,
  onTripChange,
  routeDir = "round",
  onRouteDirChange,
  goingDate,
  returnDate,
  minDate,
  maxDate,
  onGoingDateChange,
  onReturnDateChange,
  goingLeft,
  returnLeft,
  dailyLimit,
  showTripToggle = true,
  ctaLabel,
  onSubmit,
  className = "",
}: BaseProps) {
  const bn = locale === "bn"
  const T = (b: string, e: string) => (bn ? b : e)
  const goingRef = useRef<HTMLInputElement>(null)
  const returnRef = useRef<HTMLInputElement>(null)
  const isRound = trip === "round"
  const oneWayDir: "coxToSm" | "smToCox" = routeDir === "smToCox" ? "smToCox" : "coxToSm"

  const openPicker = (ref: React.RefObject<HTMLInputElement | null>) => {
    const el = ref.current
    if (!el) return
    try {
      el.showPicker?.()
    } catch {
      el.focus()
    }
  }

  const handleGoingChange = (val: string) => {
    if (!val) return
    onGoingDateChange(val)
    if (isRound && onReturnDateChange && (!returnDate || returnDate < val)) {
      onReturnDateChange(addDaysIso(val, 1, maxDate))
    }
  }

  const effectiveLeft =
    goingLeft != null
      ? isRound && returnDate && returnDate !== goingDate && returnLeft != null
        ? Math.min(goingLeft, returnLeft)
        : goingLeft
      : null

  return (
    <div
      className={`rounded-[1.5rem] bg-white p-3.5 text-ink shadow-[0_18px_44px_rgba(6,21,46,0.18)] ring-1 ring-[#dde7f2] sm:p-4 ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {showTripToggle && onTripChange ? (
        <div className="mb-2.5 flex items-center justify-center">
          <div className="inline-grid w-full grid-cols-2 gap-1 rounded-full bg-[#eef4fb] p-1 text-xs font-extrabold ring-1 ring-[#d8e4f0]">
            <button
              type="button"
              onClick={() => {
                onTripChange("round")
                onRouteDirChange?.("round")
                if (onReturnDateChange && (!returnDate || returnDate < goingDate)) {
                  onReturnDateChange(addDaysIso(goingDate, 1, maxDate))
                }
              }}
              aria-pressed={isRound}
              className={`rounded-full px-3 py-1.5 transition ${isRound ? "bg-brand text-white shadow-sm" : "text-[#4c6078] hover:text-ink"}`}
            >
              {T("আসা-যাওয়া (Round Trip)", "Round Trip")}
            </button>
            <button
              type="button"
              onClick={() => {
                onTripChange("oneway")
                if (routeDir === "round") onRouteDirChange?.("coxToSm")
              }}
              aria-pressed={!isRound}
              className={`rounded-full px-3 py-1.5 transition ${!isRound ? "bg-brand text-white shadow-sm" : "text-[#4c6078] hover:text-ink"}`}
            >
              {T("একমুখী (One Way)", "One Way")}
            </button>
          </div>
        </div>
      ) : null}

      {/* Top Row: ROUTE */}
      <div className="rounded-xl border border-[#d9e5f0] bg-[#f8fbff] px-3 py-2 text-center sm:rounded-2xl sm:px-3.5 sm:py-2.5">
        <p className="text-[9.5px] font-bold tracking-[0.09em] text-[#5e7187] uppercase sm:text-[11px]">
          {T("রুট · ROUTE", "ROUTE")}
        </p>
        {isRound ? (
          <p className="mt-0.5 text-[13px] font-extrabold tracking-tight text-[#33465a] sm:text-[17px]">
            {T("কক্সবাজার ⇄ সেন্ট মার্টিন", "Cox’s Bazar ⇄ Saint Martin")}
          </p>
        ) : onRouteDirChange ? (
          <div className="mt-1 flex items-center justify-center gap-2">
            <span className="text-[12.5px] font-extrabold tracking-tight text-[#33465a] sm:text-[16px]">
              {oneWayDir === "smToCox"
                ? T("সেন্ট মার্টিন → কক্সবাজার", "Saint Martin → Cox’s Bazar")
                : T("কক্সবাজার → সেন্ট মার্টিন", "Cox’s Bazar → Saint Martin")}
            </span>
            <button
              type="button"
              onClick={() => onRouteDirChange(oneWayDir === "smToCox" ? "coxToSm" : "smToCox")}
              className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-extrabold text-brand transition hover:bg-brand hover:text-white"
              title={T("রুট বদলান", "Swap direction")}
            >
              <ArrowRightLeft className="size-3" aria-hidden /> {T("বদলান", "Swap")}
            </button>
          </div>
        ) : (
          <p className="mt-0.5 text-[15px] font-extrabold tracking-tight text-[#33465a] sm:text-[17px]">
            {oneWayDir === "smToCox"
              ? T("সেন্ট মার্টিন → কক্সবাজার", "Saint Martin → Cox’s Bazar")
              : T("কক্সবাজার → সেন্ট মার্টিন", "Cox’s Bazar → Saint Martin")}
          </p>
        )}
      </div>

      {/* Second Row: GOING DATE | RETURN DATE */}
      <div className={`mt-2.5 grid gap-2.5 sm:mt-3 sm:gap-3 ${isRound ? "grid-cols-2" : "grid-cols-1"}`}>
        {/* GOING DATE */}
        <div
          onClick={() => openPicker(goingRef)}
          className="relative cursor-pointer rounded-2xl border border-[#d9e5f0] bg-[#f8fbff] px-3 py-2.5 text-center transition hover:border-brand/50 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15"
        >
          <label
            htmlFor="ship-going-date"
            className="block cursor-pointer text-[10px] font-bold tracking-[0.09em] text-[#5e7187] uppercase sm:text-[11px]"
          >
            {isRound ? T("যাওয়ার তারিখ · GOING", "GOING DATE") : T("যাত্রার তারিখ · JOURNEY DATE", "JOURNEY DATE")}
          </label>
          <div className="mt-0.5 flex items-center justify-center gap-2">
            <span className="text-[15px] font-extrabold tracking-tight text-[#0a3c4e] tabular-nums sm:text-[17px]">
              {formatSlashDate(goingDate)}
            </span>
            <Calendar className="size-4 shrink-0 text-[#33465a]" aria-hidden />
          </div>
          <input
            ref={goingRef}
            id="ship-going-date"
            type="date"
            value={goingDate}
            min={minDate}
            max={maxDate}
            onChange={(e) => handleGoingChange(e.target.value)}
            aria-label={T("যাওয়ার তারিখ", "Going Date")}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>

        {/* RETURN DATE (Round Trip) */}
        {isRound ? (
          <div
            onClick={() => openPicker(returnRef)}
            className="relative cursor-pointer rounded-2xl border border-[#d9e5f0] bg-[#f8fbff] px-3 py-2.5 text-center transition hover:border-brand/50 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15"
          >
            <label
              htmlFor="ship-return-date"
              className="block cursor-pointer text-[10px] font-bold tracking-[0.09em] text-[#5e7187] uppercase sm:text-[11px]"
            >
              {T("ফেরার তারিখ · RETURN", "RETURN DATE")}
            </label>
            <div className="mt-0.5 flex items-center justify-center gap-2">
              <span className="text-[15px] font-extrabold tracking-tight text-[#0a3c4e] tabular-nums sm:text-[17px]">
                {formatSlashDate(returnDate || addDaysIso(goingDate, 1, maxDate))}
              </span>
              <Calendar className="size-4 shrink-0 text-[#33465a]" aria-hidden />
            </div>
            <input
              ref={returnRef}
              id="ship-return-date"
              type="date"
              value={returnDate || addDaysIso(goingDate, 1, maxDate)}
              min={goingDate || minDate}
              max={maxDate}
              onChange={(e) => onReturnDateChange?.(e.target.value)}
              aria-label={T("ফেরার তারিখ", "Return Date")}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
        ) : null}
      </div>

      {/* Live 100-seat slot status strip */}
      {effectiveLeft != null && dailyLimit != null ? (
        <div className="mt-3 rounded-2xl bg-[#f3f8ff] px-3 py-2 ring-1 ring-[#dce8f8]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#33465a]">
              {isRound && returnDate && returnDate !== goingDate && returnLeft != null
                ? T(
                    `যাওয়া: ${num(goingLeft ?? 0, locale)}/${num(dailyLimit, locale)} সিট · ফেরা: ${num(returnLeft, locale)}/${num(dailyLimit, locale)} সিট`,
                    `Going: ${goingLeft}/${dailyLimit} seats · Return: ${returnLeft}/${dailyLimit} seats`,
                  )
                : T(
                    `প্রতি তারিখে ${num(dailyLimit, locale)} সিট স্লট · বুকিং হলে কমে`,
                    `${dailyLimit} seats / date · updates live on booking`,
                  )}
            </span>
            <span
              className={`pill text-[11px] font-extrabold ${
                effectiveLeft <= 0
                  ? "bg-rose-100 text-rose-700"
                  : effectiveLeft <= 20
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {effectiveLeft <= 0
                ? T("সিট শেষ", "Sold out")
                : T(`${num(effectiveLeft, locale)} / ${num(dailyLimit, locale)} সিট খালি`, `${effectiveLeft} / ${dailyLimit} seats left`)}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#dce7f4]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                effectiveLeft <= 0 ? "bg-rose-500" : effectiveLeft <= 20 ? "bg-amber-500" : "bg-emerald-500"
              }`}
              style={{ width: `${Math.max(0, Math.min(100, Math.round((effectiveLeft / Math.max(1, dailyLimit)) * 100)))}%` }}
            />
          </div>
        </div>
      ) : null}

      {ctaLabel && onSubmit ? (
        <button type="button" onClick={onSubmit} className="btn-primary mt-3 h-11 w-full rounded-2xl text-sm font-extrabold">
          {ctaLabel} <ArrowRight className="size-4" aria-hidden />
        </button>
      ) : null}
    </div>
  )
}

/** Standalone Home-page quick ship search widget that navigates straight to /services/saint-martin-ship with chosen trip & dates. */
export function HomeShipQuickSearch({
  locale,
  defaultGoing,
  defaultReturn,
  minDate,
  maxDate,
  dailyLimit,
}: {
  locale: Locale
  defaultGoing: string
  defaultReturn: string
  minDate: string
  maxDate: string
  dailyLimit: number
}) {
  const router = useRouter()
  const [trip, setTrip] = useState<ShipTripType>("round")
  const [routeDir, setRouteDir] = useState<ShipRouteDir>("round")
  const [goingDate, setGoingDate] = useState(defaultGoing)
  const [returnDate, setReturnDate] = useState(defaultReturn)
  const bn = locale === "bn"

  return (
    <ShipRouteDateBox
      locale={locale}
      trip={trip}
      onTripChange={setTrip}
      routeDir={routeDir}
      onRouteDirChange={setRouteDir}
      goingDate={goingDate}
      returnDate={returnDate}
      minDate={minDate}
      maxDate={maxDate}
      onGoingDateChange={setGoingDate}
      onReturnDateChange={setReturnDate}
      showTripToggle={true}
      ctaLabel={bn ? `টিকিট দেখুন ও বুক করুন (দৈনিক ${num(dailyLimit, locale)} সিট)` : `Search & Book Tickets (${dailyLimit} seats/date)`}
      onSubmit={() => {
        const params = new URLSearchParams({ trip, date: goingDate })
        if (trip === "round" && returnDate) params.set("returnDate", returnDate)
        if (trip === "oneway" && routeDir !== "round") params.set("dir", routeDir)
        router.push(`/services/saint-martin-ship?${params.toString()}`)
      }}
    />
  )
}
