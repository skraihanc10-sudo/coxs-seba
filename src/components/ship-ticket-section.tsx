"use client"

import { useActionState, useMemo, useRef, useState, useTransition } from "react"
import Link from "next/link"
import {
  AlertCircle,
  Anchor,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  FileCheck2,
  Info,
  MessageCircle,
  Phone,
  ShieldCheck,
  Ship,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react"
import {
  checkCouponAction,
  createShipTicketBookingAction,
  type ShipBookingActionState,
} from "@/actions/booking"
import { formatDay, num, taka, telHref, whatsappHref, type Locale } from "@/lib/format"
import { unitLabel } from "@/lib/pricing"
import {
  isOneWayShipSlug,
  isRoundShipSlug,
  isStandingShipSlug,
  SHIP_GENDERS,
  SHIP_ID_TYPES,
  SHIP_MAX_ROOMS_PER_BOOKING,
  SHIP_MAX_TICKETS_PER_ID,
  shipGenderLabel,
  shipIdTypeLabel,
  type ShipGender,
  type ShipIdType,
  type ShipRouteDir,
  type ShipTripType,
} from "@/lib/ship-meta"
import { DocumentDrop } from "./document-drop"
import { addDaysIso, ShipRouteDateBox } from "./ship-route-date-box"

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

export type ShipPaymentItem = {
  id: string
  label: string
  labelBn: string
  hint: string
  hintBn: string
}

const INITIAL_STATE: ShipBookingActionState = { ok: false }

export function ShipTicketSection({
  locale,
  categoryId,
  shipImage,
  dailyLimit,
  days,
  slotsByDate,
  offerings,
  initialTrip,
  initialDir,
  initialDate,
  initialReturnDate,
  initialClassSlug,
  shipCounter,
  helpline,
  whatsapp,
  payments,
  user,
}: {
  locale: Locale
  categoryId: string
  shipImage: string
  dailyLimit: number
  days: string[]
  slotsByDate: Record<string, ShipDateSlot>
  offerings: ShipOfferingItem[]
  initialTrip?: string
  initialDir?: string
  initialDate?: string
  initialReturnDate?: string
  initialClassSlug?: string
  shipCounter?: string
  helpline: string
  whatsapp: string
  payments: ShipPaymentItem[]
  user: { name: string; phone: string; email?: string | null; role?: string } | null
}) {
  const bn = locale === "bn"
  const T = (b: string, e: string) => (bn ? b : e)
  const formRef = useRef<HTMLElement>(null)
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

  const initialMatchedOffering = useMemo(() => {
    if (!initialClassSlug) return null
    return offerings.find((o) => o.slug === initialClassSlug) ?? null
  }, [initialClassSlug, offerings])

  const resolvedInitTrip: ShipTripType = initialMatchedOffering
    ? isOneWayShipSlug(initialMatchedOffering.slug)
      ? "oneway"
      : "round"
    : initialTrip === "oneway"
      ? "oneway"
      : "round"

  const [trip, setTrip] = useState<ShipTripType>(resolvedInitTrip)
  const [routeDir, setRouteDir] = useState<ShipRouteDir>(
    resolvedInitTrip === "round" ? "round" : initialDir === "smToCox" ? "smToCox" : "coxToSm",
  )
  const [goingDate, setGoingDate] = useState(defaultGoing)
  const [returnDate, setReturnDate] = useState(defaultReturn)

  const roundOfferings = useMemo(() => offerings.filter((o) => isRoundShipSlug(o.slug)), [offerings])
  const oneWayOfferings = useMemo(() => offerings.filter((o) => isOneWayShipSlug(o.slug)), [offerings])
  const visibleOfferings = trip === "round" ? roundOfferings : oneWayOfferings

  const [selectedSlug, setSelectedSlug] = useState<string>(
    initialMatchedOffering?.slug ??
      (resolvedInitTrip === "round" ? roundOfferings[0]?.slug : oneWayOfferings[0]?.slug) ??
      offerings[0]?.slug ??
      "",
  )

  // Always keep selected offering synced with current trip type (Standing can NEVER be selected in One Way).
  const activeOffering = useMemo(() => {
    const match = visibleOfferings.find((o) => o.slug === selectedSlug)
    if (match) return match
    return visibleOfferings[0] ?? offerings[0] ?? null
  }, [visibleOfferings, selectedSlug, offerings])

  const [quantity, setQuantity] = useState(1)
  const [contactName, setContactName] = useState(user?.role === "CUSTOMER" ? user.name : "")
  const [gender, setGender] = useState<ShipGender>("MALE")
  const [phone, setPhone] = useState(user?.role === "CUSTOMER" ? user.phone : "")
  const [email, setEmail] = useState(user?.role === "CUSTOMER" ? (user.email ?? "") : "")
  const [idType, setIdType] = useState<ShipIdType>("NID")
  const [idNumber, setIdNumber] = useState("")
  const [companions, setCompanions] = useState("")
  const [notes, setNotes] = useState("")
  const [nidCount, setNidCount] = useState(0)
  const [payment, setPayment] = useState(payments[0]?.id ?? "CASH")
  const [couponCode, setCouponCode] = useState("")
  const [coupon, setCoupon] = useState<{ code: string; discount: number; label: string } | null>(null)
  const [couponNote, setCouponNote] = useState("")
  const [checkingCoupon, startCheckingCoupon] = useTransition()
  const [clientError, setClientError] = useState("")
  const [formKey, setFormKey] = useState(0)

  const [actionState, formAction, pending] = useActionState(createShipTicketBookingAction, INITIAL_STATE)
  const [dismissedReceiptAt, setDismissedReceiptAt] = useState<number | null>(null)
  const receipt = actionState.ok && actionState.receipt && actionState.at !== dismissedReceiptAt ? actionState.receipt : null

  const isRound = trip === "round"
  const goingSlot = slotsByDate[goingDate] ?? { limit: dailyLimit, booked: 0, left: dailyLimit, bySlug: {} }
  const returnSlot = slotsByDate[returnDate] ?? { limit: dailyLimit, booked: 0, left: dailyLimit, bySlug: {} }
  const effectiveDayLeft =
    isRound && returnDate && returnDate !== goingDate ? Math.min(goingSlot.left, returnSlot.left) : goingSlot.left

  const classLeftFor = (o: ShipOfferingItem) => {
    if (o.paused) return 0
    const goingClassLeft = Math.max(0, o.classCap - (goingSlot.bySlug[o.slug] ?? 0))
    const returnClassLeft =
      isRound && returnDate && returnDate !== goingDate ? Math.max(0, o.classCap - (returnSlot.bySlug[o.slug] ?? 0)) : o.classCap
    return Math.max(0, Math.min(effectiveDayLeft, goingClassLeft, returnClassLeft))
  }

  const activeClassLeft = activeOffering ? classLeftFor(activeOffering) : 0
  const maxPerBooking = activeOffering?.pricing === "PER_ROOM" ? SHIP_MAX_ROOMS_PER_BOOKING : SHIP_MAX_TICKETS_PER_ID
  const effectiveMaxQty = Math.max(1, Math.min(maxPerBooking, Math.max(1, activeClassLeft)))
  const safeQty = Math.min(quantity, effectiveMaxQty)
  const subtotal = (activeOffering?.price ?? 0) * safeQty
  const discount = coupon ? Math.min(coupon.discount, subtotal) : 0
  const payable = Math.max(0, subtotal - discount)

  const handleTripSwitch = (nextTrip: ShipTripType) => {
    setTrip(nextTrip)
    if (nextTrip === "round") {
      setRouteDir("round")
      if (!returnDate || returnDate < goingDate) {
        setReturnDate(addDaysIso(goingDate, 1, maxDate))
      }
      // Map equivalent class when switching from One Way to Round Trip.
      const mapped = selectedSlug.replace("-oneway", "-round")
      const found = roundOfferings.find((o) => o.slug === mapped)
      setSelectedSlug(found?.slug ?? roundOfferings[0]?.slug ?? "")
    } else {
      setRouteDir((prev) => (prev === "smToCox" ? "smToCox" : "coxToSm"))
      // Standing ticket has NO One Way equivalent — fall back cleanly to Deluxe Chair (One Way).
      const mapped = isStandingShipSlug(selectedSlug)
        ? "nijhum-dwip-deluxe-oneway"
        : selectedSlug.replace("-round", "-oneway")
      const found = oneWayOfferings.find((o) => o.slug === mapped)
      setSelectedSlug(found?.slug ?? oneWayOfferings[0]?.slug ?? "")
    }
    setCoupon(null)
    setCouponNote("")
    setClientError("")
  }

  const handleSelectOffering = (o: ShipOfferingItem, scrollToForm = true) => {
    setSelectedSlug(o.slug)
    if (isStandingShipSlug(o.slug) && trip !== "round") {
      setTrip("round")
      setRouteDir("round")
    }
    const maxForClass = o.pricing === "PER_ROOM" ? SHIP_MAX_ROOMS_PER_BOOKING : SHIP_MAX_TICKETS_PER_ID
    if (quantity > maxForClass) setQuantity(maxForClass)
    setCoupon(null)
    setCouponNote("")
    setClientError("")
    if (scrollToForm && formRef.current) {
      formRef.current.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  function applyCoupon() {
    if (!couponCode.trim()) return
    const fd = new FormData()
    fd.set("code", couponCode)
    fd.set("categoryId", categoryId)
    fd.set("work", String(subtotal))
    startCheckingCoupon(async () => {
      const r = await checkCouponAction(fd)
      if (r.ok && r.discount != null) {
        setCoupon({ code: couponCode.trim().toUpperCase(), discount: r.discount, label: r.label ?? "" })
        setCouponNote("")
      } else {
        setCoupon(null)
        setCouponNote(r.error ?? "")
      }
    })
  }

  function handleClientValidate(e: React.FormEvent<HTMLFormElement>) {
    setClientError("")
    if (!activeOffering) {
      e.preventDefault()
      setClientError(T("অনুগ্রহ করে একটি সিট বা কেবিন ক্লাস বেছে নিন।", "Please choose a seat or cabin class."))
      return
    }
    if (activeClassLeft <= 0) {
      e.preventDefault()
      setClientError(T("এই তারিখে এই ক্লাসের সিট শেষ হয়ে গেছে। অন্য তারিখ বা ক্লাস বেছে নিন।", "This class is sold out on this date. Pick another date or class."))
      return
    }
    if (isStandingShipSlug(activeOffering.slug) && (!isRound || !returnDate)) {
      e.preventDefault()
      setClientError(T("স্ট্যান্ডিং টিকিট শুধুমাত্র আসা-যাওয়া (Round Trip)-এর জন্য; ফেরার তারিখ বেছে নিন।", "Standing ticket is Round Trip ONLY. Please choose a return date."))
      return
    }
    if (contactName.trim().length < 2) {
      e.preventDefault()
      setClientError(T("NID / পাসপোর্ট অনুযায়ী যাত্রীর পুরো নাম লিখুন।", "Enter passenger full name as on NID / Passport."))
      return
    }
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ""))) {
      e.preventDefault()
      setClientError(T("সঠিক ১১ সংখ্যার মোবাইল / হোয়াটসঅ্যাপ নম্বর দিন (01XXXXXXXXX)।", "Enter a valid 11-digit mobile / WhatsApp number (01XXXXXXXXX)."))
      return
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      e.preventDefault()
      setClientError(T("সঠিক ইমেইল দিন অথবা ঘরটি খালি রাখুন।", "Enter a valid email address or leave it empty."))
      return
    }
    const cleanId = idNumber.replace(/[\s-]/g, "")
    if (idType === "NID" && !/^(\d{10}|\d{13}|\d{17})$/.test(cleanId)) {
      e.preventDefault()
      setClientError(T("NID নম্বর ১০, ১৩ বা ১৭ সংখ্যার হতে হবে।", "NID number must be 10, 13 or 17 digits."))
      return
    }
    if (idType === "BIRTH" && !/^\d{10,17}$/.test(cleanId)) {
      e.preventDefault()
      setClientError(T("জন্ম নিবন্ধন নম্বর ১০ থেকে ১৭ সংখ্যার হতে হবে।", "Birth Certificate number must be 10 to 17 digits."))
      return
    }
    if (idType === "PASSPORT" && !/^[A-Za-z0-9]{5,20}$/.test(cleanId)) {
      e.preventDefault()
      setClientError(T("সঠিক পাসপোর্ট নম্বর দিন।", "Enter a valid Passport number."))
      return
    }
    if (nidCount < 1) {
      e.preventDefault()
      setClientError(T("যাত্রীর NID / পাসপোর্ট / জন্ম নিবন্ধনের ছবি অথবা PDF আপলোড করুন।", "Please upload your NID / Passport / Birth Certificate photo or PDF."))
      return
    }
  }

  const activeIdMeta = SHIP_ID_TYPES.find((x) => x.id === idType) ?? SHIP_ID_TYPES[0]
  const displayError = clientError || (!actionState.ok ? actionState.error : "")

  return (
    <div className="space-y-6">
      {/* 1. Official Ship Hero Showcase + Floating Round-Trip / One-Way Date Box */}
      <section className="relative overflow-hidden rounded-[2rem] bg-navy text-white shadow-[0_22px_55px_rgba(6,21,46,0.22)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shipImage} alt="ST Nijhum Dwip Cruise" className="absolute inset-0 h-full w-full object-cover" />
        <span
          className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(6,21,46,0.38)_0%,rgba(6,21,46,0.68)_52%,rgba(6,21,46,0.92)_100%)]"
          aria-hidden
        />

        <div className="relative grid gap-5 p-4 md:grid-cols-[1.06fr_0.94fr] md:items-end md:p-7">
          <div className="space-y-3">
            <span className="pill inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-300/40 backdrop-blur-md">
              <BadgeCheck className="size-3.5" aria-hidden />{" "}
              {T("অফিশিয়াল শিপ পার্টনার · ট্যুরিস্ট সিজন ২০২৬–২০২৭", "Official Ship Partner · Tourist Season 2026–2027")}
            </span>
            <h2 className="display text-2xl leading-tight text-white md:text-3xl">
              {T("এসটি নিঝুম দ্বীপ ক্রুজ (ST Nijhum Dwip Cruise)", "ST Nijhum Dwip Cruise")}
            </h2>
            <p className="text-sm leading-relaxed text-white/85">
              {T(
                `রুট: কক্সবাজার (বিআইডব্লিউটিএ নুনিয়ারছড়া ঘাট) ⇄ সেন্ট মার্টিন জেটি ঘাট (~৪.৫ ঘণ্টা)। আসা-যাওয়া (Round Trip), একমুখী (One Way) এবং এক্সট্রা স্ট্যান্ডিং টিকিট (শুধুমাত্র আসা-যাওয়া)। প্রতি তারিখে ${num(dailyLimit, locale)} সিট লাইভ স্লট।`,
                `Route: Cox's Bazar (BIWTA Nuniarchhara Jetty) ⇄ Saint Martin Jetty Ghat (~4.5h). Book Round Trip, One Way, or Standing Ticket (Round Trip ONLY). ${dailyLimit} live website seats per date.`,
              )}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5 text-xs font-bold">
              <span className="glass inline-flex items-center gap-1 rounded-full px-3 py-1 text-white">
                <Users className="size-3.5 text-cyan" aria-hidden />{" "}
                {T(`প্রতি তারিখে ${num(dailyLimit, locale)} সিট`, `${dailyLimit} seats / date`)}
              </span>
              <span className="glass inline-flex items-center gap-1 rounded-full px-3 py-1 text-white">
                <Clock3 className="size-3.5 text-amber-300" aria-hidden />{" "}
                {T("সকাল ৭:০০ ছাড়ে · ১ ঘণ্টা আগে রিপোর্টিং", "Departs 7:00 AM · Report 1h early")}
              </span>
              <span className="glass inline-flex items-center gap-1 rounded-full px-3 py-1 text-white">
                <ShieldCheck className="size-3.5 text-emerald-300" aria-hidden />{" "}
                {T("অগ্রিম অনলাইন পেমেন্ট নেই", "No upfront online payment")}
              </span>
              <span className="glass inline-flex items-center gap-1 rounded-full px-3 py-1 text-white">
                <Anchor className="size-3.5 text-cyan" aria-hidden />{" "}
                {T("১৪১ ফুট · Twin SCANIA V8", "141 ft · Twin SCANIA V8")}
              </span>
            </div>
          </div>

          <ShipRouteDateBox
            locale={locale}
            trip={trip}
            onTripChange={handleTripSwitch}
            routeDir={routeDir}
            onRouteDirChange={setRouteDir}
            goingDate={goingDate}
            returnDate={returnDate}
            minDate={minDate}
            maxDate={maxDate}
            onGoingDateChange={setGoingDate}
            onReturnDateChange={setReturnDate}
            goingLeft={goingSlot.left}
            returnLeft={returnSlot.left}
            dailyLimit={dailyLimit}
            showTripToggle={true}
          />
        </div>
      </section>

      {/* 2. Live Official Fare Table synced to Round Trip / One Way + Selected Dates */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-navy px-4 py-3 text-white">
          <h2 className="flex items-center gap-2 text-sm font-extrabold">
            <Ship className="size-4 text-cyan" aria-hidden />{" "}
            {isRound
              ? T("অফিশিয়াল ভাড়া তালিকা · আসা-যাওয়া (Round Trip)", "Official Fare Table · Round Trip")
              : T("অফিশিয়াল ভাড়া তালিকা · একমুখী (One Way)", "Official Fare Table · One Way")}
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white/85">
            <span>
              {formatDay(goingDate, locale)}
              {isRound && returnDate ? ` ⇄ ${formatDay(returnDate, locale)}` : ""}
            </span>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-white">
              {effectiveDayLeft <= 0
                ? T("সিট শেষ", "Sold out")
                : T(`${num(effectiveDayLeft, locale)} সিট খালি`, `${effectiveDayLeft} seats left`)}
            </span>
          </div>
        </div>

        <ul className="divide-y divide-line">
          {visibleOfferings.map((o) => {
            const classLeft = classLeftFor(o)
            const out = o.paused || classLeft <= 0
            const standing = isStandingShipSlug(o.slug)
            const selected = activeOffering?.id === o.id
            const label = (bn ? o.nameBn : o.name).split(" · ").slice(1).join(" · ") || (bn ? o.nameBn : o.name)
            const isRoom = o.pricing === "PER_ROOM"
            return (
              <li
                key={o.id}
                className={`grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 px-4 py-3.5 transition sm:grid-cols-[1fr_auto_auto_auto] ${
                  selected && !out ? "bg-brand-soft/65 ring-1 ring-inset ring-brand/25" : ""
                } ${out ? "opacity-60" : "hover:bg-canvas/70"}`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-extrabold text-ink">{label}</p>
                    {standing ? (
                      <span className="pill bg-amber-100 text-[11px] font-extrabold text-amber-900">
                        <Sparkles className="size-3" aria-hidden />{" "}
                        {T("শুধুমাত্র আসা-যাওয়া (Round Trip Only)", "Round Trip Only")}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{bn ? o.detailBn : o.detail}</p>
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
                  <button
                    type="button"
                    onClick={() => handleSelectOffering(o, true)}
                    className={`col-start-2 h-9 px-4 text-xs font-extrabold sm:col-start-auto ${
                      selected ? "btn-primary" : "btn-soft"
                    }`}
                  >
                    {selected ? T("সিলেক্ট করা ✓", "Selected ✓") : T("বুক করুন", "Book now")}
                  </button>
                )}
              </li>
            )
          })}
        </ul>

        {!isRound ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950">
            <p className="flex items-center gap-1.5 font-bold">
              <Info className="size-4 shrink-0 text-amber-700" aria-hidden />
              {T(
                "স্ট্যান্ডিং টিকিট (Standing Ticket) শুধুমাত্র আসা-যাওয়া (Round Trip)-এর জন্য — একমুখী (One Way) স্ট্যান্ডিং টিকিট পাওয়া যায় না।",
                "Standing Ticket is strictly Round Trip ONLY — One Way Standing tickets are not available.",
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                handleTripSwitch("round")
                const standingRow = roundOfferings.find((o) => isStandingShipSlug(o.slug))
                if (standingRow) setSelectedSlug(standingRow.slug)
              }}
              className="btn-primary h-8 shrink-0 px-3 text-xs font-extrabold"
            >
              {T("আসা-যাওয়া স্ট্যান্ডিং দেখুন", "View Round-Trip Standing")}
            </button>
          </div>
        ) : null}
      </section>

      {/* 3. Direct Online Ticket Booking Form (1:1 stnijhumdwipship.com Booking Flow) */}
      <section id="ship-booking-form" ref={formRef} className="scroll-mt-20">
        {receipt ? (
          <div className="card space-y-4 border-2 border-emerald-300 bg-[linear-gradient(135deg,#f0fdf4,#ffffff)] p-5 shadow-[0_18px_45px_rgba(6,78,59,0.12)] md:p-7">
            <div className="flex items-start gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                <CheckCircle2 className="size-6" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="pill bg-emerald-100 text-emerald-900">
                  {T("বুকিং রিকোয়েস্ট সফলভাবে জমা হয়েছে!", "Booking Request Submitted!")}
                </p>
                <h3 className="display mt-1 text-2xl font-extrabold text-ink">
                  {T(`বুকিং কোড: ${receipt.code}`, `Booking Code: ${receipt.code}`)}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {T(
                    "ST Nijhum Dwip পার্টনার ও HANDYO টিম আপনার NID যাচাই করে ফোন, হোয়াটসঅ্যাপ ও ইমেইলে কনফার্মেশন পাঠিয়ে দেবে। কোনো অগ্রিম অনলাইন পেমেন্ট কাটা হয়নি।",
                    "Our ST Nijhum Dwip partner & HANDYO team will verify your ID and contact you via Phone, WhatsApp & Email to confirm. No upfront online payment was charged.",
                  )}
                </p>
              </div>
            </div>

            <div className="divide-y divide-line rounded-2xl bg-white p-4 text-sm ring-1 ring-emerald-200">
              <SummaryRow k={T("জাহাজ ও ক্লাস", "Ship & Class")} v={bn ? receipt.offeringNameBn : receipt.offeringName} />
              <SummaryRow k={T("রুট", "Route")} v={bn ? receipt.routeLabelBn : receipt.routeLabelEn} />
              <SummaryRow
                k={receipt.tripType === "round" ? T("যাওয়ার তারিখ", "Going Date") : T("যাত্রার তারিখ", "Journey Date")}
                v={`${formatDay(receipt.visitDate, locale)} · ${T("সকাল ৭:০০ (নুনিয়ারছড়া ঘাট)", "7:00 AM (Nuniarchhara)")}`}
              />
              {receipt.returnDate ? (
                <SummaryRow k={T("ফেরার তারিখ", "Return Date")} v={formatDay(receipt.returnDate, locale)} />
              ) : null}
              <SummaryRow
                k={T("পরিমাণ", "Quantity")}
                v={`${num(receipt.quantity, locale)} ${bn ? receipt.unitLabelBn : receipt.unitLabelEn}`}
              />
              <SummaryRow
                k={T("যাত্রী", "Passenger")}
                v={`${receipt.contactName} (${shipGenderLabel(receipt.gender, locale)}) · ${receipt.phone}`}
              />
              {receipt.email ? <SummaryRow k={T("ইমেইল", "Email")} v={receipt.email} /> : null}
              <SummaryRow
                k={T("পরিচয়পত্র", "ID Document")}
                v={`${shipIdTypeLabel(receipt.idType, locale)} · ${receipt.idNumber}`}
              />
              <SummaryRow k={T("মোট ভাড়া", "Total Fare")} v={taka(receipt.total, locale)} bold />
              <SummaryRow k={T("টিকিট সংগ্রহের কাউন্টার", "Ticket Pickup Counter")} v={bn ? receipt.counterBn : receipt.counterEn} />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href={whatsappHref(
                  whatsapp,
                  [
                    `আসসালামু আলাইকুম, আমি HANDYO-তে ST Nijhum Dwip Cruise-এর টিকিট বুকিং রিকোয়েস্ট দিয়েছি।`,
                    `বুকিং কোড: ${receipt.code}`,
                    `ক্লাস: ${receipt.offeringNameBn}`,
                    `যাত্রা: ${receipt.visitDate}${receipt.returnDate ? ` ⇄ ${receipt.returnDate}` : ""}`,
                    `পরিমাণ: ${receipt.quantity}`,
                    `নাম: ${receipt.contactName} (${receipt.idType}: ${receipt.idNumber})`,
                    `মোট ভাড়া: ৳${receipt.total}`,
                    `অনুগ্রহ করে কনফার্ম করে দিন।`,
                  ].join("\n"),
                )}
                target="_blank"
                rel="noreferrer"
                className="btn-primary h-11 px-5 text-sm font-extrabold"
              >
                <MessageCircle className="size-4" aria-hidden />{" "}
                {T("WhatsApp-এ দ্রুত কনফার্ম করুন", "Fast Confirm on WhatsApp")}
              </a>
              {receipt.viewHref ? (
                <Link href={receipt.viewHref} className="btn-soft h-11 px-5 text-sm font-extrabold">
                  <Ticket className="size-4" aria-hidden /> {bn ? receipt.viewLabelBn : receipt.viewLabelEn}
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setDismissedReceiptAt(actionState.at ?? Date.now())
                  setFormKey((k) => k + 1)
                  setNidCount(0)
                  setIdNumber("")
                  setCompanions("")
                  setNotes("")
                  setCoupon(null)
                  setCouponCode("")
                }}
                className="btn-ghost h-11 bg-white px-4 text-sm font-bold"
              >
                {T("আরেকটি টিকিট বুক করুন", "Book Another Ticket")}
              </button>
            </div>
          </div>
        ) : (
          <form
            key={formKey}
            action={formAction}
            onSubmit={handleClientValidate}
            className="card overflow-hidden shadow-[0_18px_45px_rgba(6,21,46,0.09)]"
          >
            <div className="border-b border-line bg-[linear-gradient(135deg,#081d3d,#0d2e60)] px-5 py-4 text-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-cyan uppercase">
                    {T("অনলাইন শিপ টিকিট বুকিং ফর্ম", "ONLINE SHIP TICKET BOOKING FORM")}
                  </p>
                  <h3 className="display mt-0.5 text-xl font-extrabold text-white md:text-2xl">
                    {T("ST Nijhum Dwip Cruise — টিকিট অর্ডার করুন", "ST Nijhum Dwip Cruise — Book Your Ticket")}
                  </h3>
                </div>
                <span className="pill bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-300/40">
                  {T("কোনো অগ্রিম পেমেন্ট নয়", "No Online Payment Required")}
                </span>
              </div>
            </div>

            <input type="hidden" name="offeringId" value={activeOffering?.id ?? ""} />
            <input type="hidden" name="tripType" value={trip} />
            <input type="hidden" name="routeDir" value={isRound ? "round" : routeDir} />
            <input type="hidden" name="visitDate" value={goingDate} />
            <input type="hidden" name="returnDate" value={isRound ? returnDate : ""} />
            <input type="hidden" name="quantity" value={safeQty} />
            <input type="hidden" name="gender" value={gender} />
            <input type="hidden" name="idType" value={idType} />
            <input type="hidden" name="paymentMethod" value={payment} />
            <input type="hidden" name="couponCode" value={coupon?.code ?? ""} />

            <div className="space-y-5 p-4 md:p-6">
              {/* Step A: Trip, Class & Ticket Count */}
              <div className="rounded-2xl border border-line bg-canvas/70 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-ink">
                    {T("১. ট্রিপ, সিট ক্লাস ও টিকিট সংখ্যা", "1. Trip, Seat Class & Quantity")}
                  </p>
                  <div className="inline-grid grid-cols-2 gap-1 rounded-full bg-white p-1 text-xs font-extrabold ring-1 ring-line">
                    <button
                      type="button"
                      onClick={() => handleTripSwitch("round")}
                      className={`rounded-full px-3 py-1 transition ${isRound ? "bg-brand text-white" : "text-muted-foreground hover:text-ink"}`}
                    >
                      {T("আসা-যাওয়া", "Round Trip")}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTripSwitch("oneway")}
                      className={`rounded-full px-3 py-1 transition ${!isRound ? "bg-brand text-white" : "text-muted-foreground hover:text-ink"}`}
                    >
                      {T("একমুখী", "One Way")}
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="ship-class-select">
                      {T("সিট / কেবিন ক্লাস বেছে নিন", "Select Seat / Cabin Class")}
                    </label>
                    <select
                      id="ship-class-select"
                      value={activeOffering?.slug ?? ""}
                      onChange={(e) => {
                        const found = visibleOfferings.find((o) => o.slug === e.target.value)
                        if (found) handleSelectOffering(found, false)
                      }}
                      className="field bg-white"
                    >
                      {visibleOfferings.map((o) => {
                        const clsName = (bn ? o.nameBn : o.name).split(" · ").slice(1).join(" · ") || (bn ? o.nameBn : o.name)
                        const left = classLeftFor(o)
                        return (
                          <option key={o.id} value={o.slug} disabled={o.paused || left <= 0}>
                            {clsName} — {taka(o.price, locale)}/{unitLabel(o.pricing, locale)}
                            {isStandingShipSlug(o.slug) ? (bn ? " (শুধু আসা-যাওয়া)" : " (Round Trip Only)") : ""}
                            {left <= 0 ? (bn ? " [সিট শেষ]" : " [Sold Out]") : ""}
                          </option>
                        )
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="label">
                      {activeOffering?.pricing === "PER_ROOM"
                        ? T("কতটি রুম? (সর্বোচ্চ ২টি)", "How many rooms? (Max 2)")
                        : T(`কতজনের টিকিট? (সর্বোচ্চ ${num(SHIP_MAX_TICKETS_PER_ID, locale)}টি / আইডি)`, `Number of Tickets (Max ${SHIP_MAX_TICKETS_PER_ID} / ID)`)}
                    </label>
                    <div className="flex items-center justify-between rounded-xl border border-line bg-white px-3 py-1.5">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="grid size-9 place-items-center rounded-full bg-canvas text-lg font-extrabold text-ink ring-1 ring-line hover:bg-brand-soft"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="text-base font-extrabold text-ink tabular-nums">
                        {num(safeQty, locale)}{" "}
                        <span className="text-xs font-semibold text-muted-foreground">
                          {activeOffering ? unitLabel(activeOffering.pricing, locale) : ""}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(effectiveMaxQty, q + 1))}
                        className="grid size-9 place-items-center rounded-full bg-brand text-lg font-extrabold text-white hover:opacity-90"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="form-going-date">
                      {isRound ? T("যাওয়ার তারিখ", "Going Date") : T("যাত্রার তারিখ", "Journey Date")}
                    </label>
                    <input
                      id="form-going-date"
                      type="date"
                      value={goingDate}
                      min={minDate}
                      max={maxDate}
                      onChange={(e) => {
                        const nextVal = e.target.value
                        if (!nextVal) return
                        setGoingDate(nextVal)
                        if (isRound && (!returnDate || returnDate < nextVal)) {
                          setReturnDate(addDaysIso(nextVal, 1, maxDate))
                        }
                      }}
                      className="field bg-white"
                      required
                    />
                  </div>
                  {isRound ? (
                    <div>
                      <label className="label" htmlFor="form-return-date">
                        {T("ফেরার তারিখ (বাধ্যতামূলক)", "Return Date (Required)")}
                      </label>
                      <input
                        id="form-return-date"
                        type="date"
                        value={returnDate}
                        min={goingDate || minDate}
                        max={maxDate}
                        onChange={(e) => setReturnDate(e.target.value)}
                        className="field bg-white"
                        required
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="label" htmlFor="form-oneway-dir">
                        {T("যাত্রার দিক (একমুখী রুট)", "One Way Route Direction")}
                      </label>
                      <select
                        id="form-oneway-dir"
                        value={routeDir === "smToCox" ? "smToCox" : "coxToSm"}
                        onChange={(e) => setRouteDir(e.target.value as ShipRouteDir)}
                        className="field bg-white"
                      >
                        <option value="coxToSm">{T("কক্সবাজার → সেন্ট মার্টিন (সকাল ৭:০০)", "Cox's Bazar → Saint Martin (7:00 AM)")}</option>
                        <option value="smToCox">{T("সেন্ট মার্টিন → কক্সবাজার (বিকেল)", "Saint Martin → Cox's Bazar (Afternoon)")}</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Step B: Lead Passenger Information (1:1 stnijhumdwipship.com Fields) */}
              <div className="space-y-4">
                <p className="text-sm font-extrabold text-ink">
                  {T("২. প্রধান যাত্রীর তথ্য ও পরিচয়পত্র (NID / পাসপোর্ট)", "2. Lead Passenger Details & Photo ID")}
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="ship-contact-name">
                      {T("যাত্রীর পুরো নাম (NID / পাসপোর্ট অনুযায়ী) *", "Passenger Full Name (as on ID) *")}
                    </label>
                    <input
                      id="ship-contact-name"
                      name="contactName"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="field"
                      placeholder={T("যেমন: মোঃ রাহাতুল ইসলাম", "e.g. Md. Rahatul Islam")}
                      maxLength={80}
                      required
                    />
                  </div>
                  <div>
                    <p className="label">{T("লিঙ্গ (Gender) *", "Gender *")}</p>
                    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={T("লিঙ্গ", "Gender")}>
                      {SHIP_GENDERS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          role="radio"
                          aria-checked={gender === g.id}
                          onClick={() => setGender(g.id)}
                          className="chip justify-center text-xs"
                          data-on={gender === g.id}
                        >
                          {bn ? g.bn : g.en}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="ship-phone">
                      {T("মোবাইল / হোয়াটসঅ্যাপ নম্বর (১১ সংখ্যা) *", "Mobile / WhatsApp Number (11 digits) *")}
                    </label>
                    <input
                      id="ship-phone"
                      name="phone"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="field"
                      placeholder="01XXXXXXXXX"
                      maxLength={20}
                      required
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="ship-email">
                      {T("ইমেইল (ঐচ্ছিক — বুকিং কপির জন্য)", "Email (optional — for booking copy)")}
                    </label>
                    <input
                      id="ship-email"
                      name="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="field"
                      placeholder="name@example.com"
                      maxLength={120}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="ship-id-type">
                      {T("পরিচয়পত্রের ধরন *", "ID Document Type *")}
                    </label>
                    <select
                      id="ship-id-type"
                      value={idType}
                      onChange={(e) => setIdType(e.target.value as ShipIdType)}
                      className="field"
                    >
                      {SHIP_ID_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {bn ? t.bn : t.en}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="ship-id-number">
                      {T("পরিচয়পত্র নম্বর *", "ID Number *")}
                    </label>
                    <input
                      id="ship-id-number"
                      name="idNumber"
                      value={idNumber}
                      onChange={(e) => setIdNumber(e.target.value)}
                      className="field"
                      placeholder={bn ? activeIdMeta.placeholderBn : activeIdMeta.placeholderEn}
                      maxLength={40}
                      required
                    />
                  </div>
                </div>

                <DocumentDrop
                  name="photos"
                  max={4}
                  required={false}
                  onCountChange={setNidCount}
                  label={T("NID / পাসপোর্ট / জন্ম নিবন্ধনের ছবি বা PDF আপলোড *", "Upload NID / Passport / Birth Certificate Photo or PDF *")}
                  hint={T(
                    "ছবি বা PDF আপলোড করুন (JPG, PNG, WebP, PDF · সর্বোচ্চ ৪টি ফাইল · প্রতিটি ৫ MB-এর কম)",
                    "Upload front photo or PDF (JPG, PNG, WebP, PDF · up to 4 files · under 5 MB each)",
                  )}
                  note={T(
                    "আপনার পরিচয়পত্র শুধু টিকিট কনফার্মেশন ও ট্রাভেল পাসের জন্য ST Nijhum Dwip পার্টনার ও HANDYO অফিস যাচাই করবে।",
                    "Your ID is securely verified only by our ST Nijhum Dwip partner & HANDYO office for ticket confirmation & travel pass.",
                  )}
                  choose={T("NID / পাসপোর্ট ছবি বা PDF বেছে নিন", "Choose NID / Passport Photo or PDF")}
                  empty={T("এখনো কোনো ফাইল যোগ করা হয়নি", "No ID photo or PDF added yet")}
                />

                {safeQty > 1 ? (
                  <div>
                    <label className="label" htmlFor="ship-companions">
                      {T("অন্য যাত্রীদের নাম ও NID (ঐচ্ছিক — ট্রাভেল পাসের জন্য)", "Co-passengers' Names & IDs (optional — for travel pass)")}
                    </label>
                    <textarea
                      id="ship-companions"
                      name="companions"
                      value={companions}
                      onChange={(e) => setCompanions(e.target.value)}
                      rows={2}
                      maxLength={500}
                      className="field"
                      placeholder={T("যেমন: ২. তাসনিম আক্তার (NID: ...), ৩. ... ", "e.g. 2. Tasnim Akter (NID: ...), 3. ...")}
                    />
                  </div>
                ) : (
                  <input type="hidden" name="companions" value="" />
                )}

                <div>
                  <label className="label" htmlFor="ship-notes">
                    {T("বিশেষ কোনো অনুরোধ (ঐচ্ছিক)", "Special request / note (optional)")}
                  </label>
                  <input
                    id="ship-notes"
                    name="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="field"
                    maxLength={500}
                    placeholder={T("যেমন: জানালার পাশের সিট বা একসাথে বসতে চাই", "e.g. Window seats or seats together")}
                  />
                </div>
              </div>

              {/* Step C: Coupon + Payment Preference + No Upfront Payment Banner */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-line bg-canvas/50 p-3.5">
                  <label className="label" htmlFor="ship-coupon">
                    {T("কুপন কোড (থাকলে)", "Coupon code (optional)")}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="ship-coupon"
                      value={couponCode}
                      onChange={(e) => {
                        setCouponCode(e.target.value.toUpperCase())
                        if (coupon) {
                          setCoupon(null)
                          setCouponNote("")
                        }
                      }}
                      className="field flex-1 bg-white uppercase"
                      placeholder="HANDYO10"
                      maxLength={20}
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      disabled={checkingCoupon || !couponCode.trim()}
                      className="btn-soft shrink-0 px-4 text-xs"
                    >
                      {checkingCoupon ? "…" : T("প্রয়োগ", "Apply")}
                    </button>
                  </div>
                  {coupon ? (
                    <p className="mt-1.5 text-xs font-bold text-ok">
                      ✓ {coupon.label} (−{taka(discount, locale)})
                    </p>
                  ) : null}
                  {couponNote ? <p className="mt-1.5 text-xs font-bold text-danger">{couponNote}</p> : null}
                </div>

                <div className="rounded-2xl border border-line bg-canvas/50 p-3.5">
                  <p className="label">{T("পেমেন্টের মাধ্যম (কনফার্মেশনের পর)", "Preferred Payment (After Confirmation)")}</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {payments.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPayment(p.id)}
                        className={`rounded-xl border px-2.5 py-2 text-xs font-extrabold transition ${
                          payment === p.id ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand/40"
                        }`}
                      >
                        {bn ? p.labelBn : p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/85 p-3.5 text-xs leading-relaxed text-emerald-950">
                <p className="flex items-center gap-1.5 font-extrabold text-emerald-900">
                  <FileCheck2 className="size-4 shrink-0 text-emerald-700" aria-hidden />
                  {T("কোনো অগ্রিম অনলাইন পেমেন্ট লাগবে না · হোয়াটসঅ্যাপ ও ইমেইলে কনফার্মেশন", "No Upfront Online Payment · Confirmation via WhatsApp & Email")}
                </p>
                <p className="mt-1">
                  {T(
                    "বুকিং রিকোয়েস্ট জমা দেওয়ার পর ST Nijhum Dwip পার্টনার ও HANDYO টিম আপনার NID যাচাই করে ফোন/হোয়াটসঅ্যাপ ও ইমেইলে বুকিং কনফার্ম ও পেমেন্ট তথ্য পাঠাবে। যাত্রার দিন আমাদের কাউন্টার থেকে মূল বোর্ডিং টিকিট সংগ্রহ করবেন।",
                    "After submitting, our ST Nijhum Dwip partner & HANDYO team will review your ID and contact you via Phone/WhatsApp & Email to confirm your seats and share payment details. Collect your physical boarding ticket at our counter on departure day.",
                  )}
                </p>
                {shipCounter ? (
                  <p className="mt-1 font-bold text-emerald-900">
                    {T("কাউন্টার:", "Counter:")} {shipCounter}
                  </p>
                ) : null}
              </div>

              {displayError ? (
                <div role="alert" className="flex items-start gap-2 rounded-xl bg-[var(--danger-soft)] px-3.5 py-3 text-sm font-bold text-danger">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{displayError}</span>
                </div>
              ) : null}

              {/* Inline Total + Submit Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[linear-gradient(135deg,#eef5ff,#ffffff)] p-4 ring-1 ring-brand/20">
                <div>
                  <p className="text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                    {T("মোট আনুমানিক ভাড়া", "Total Estimated Fare")}
                  </p>
                  <p className="text-2xl font-extrabold text-ink">
                    {discount ? (
                      <>
                        <span className="mr-2 text-sm font-semibold text-muted-foreground line-through">{taka(subtotal, locale)}</span>
                        {taka(payable, locale)}
                      </>
                    ) : (
                      taka(payable, locale)
                    )}
                  </p>
                  <p className="text-xs font-semibold text-muted-foreground">
                    {activeOffering ? `${num(safeQty, locale)} × ${taka(activeOffering.price, locale)}` : ""} ·{" "}
                    {isRound ? T("আসা-যাওয়া (Round Trip)", "Round Trip") : T("একমুখী (One Way)", "One Way")}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={pending || !activeOffering || activeClassLeft <= 0}
                  className="btn-primary h-12 px-6 text-sm font-extrabold disabled:opacity-60"
                >
                  {pending
                    ? T("বুকিং জমা হচ্ছে…", "Submitting Request…")
                    : T(`বুকিং রিকোয়েস্ট জমা দিন · ${taka(payable, locale)}`, `Submit Booking Request · ${taka(payable, locale)}`)}
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      {/* 4. Official Ship Rules, Boarding & Child Policies (Matched to stnijhumdwipship.com) */}
      <section className="grid gap-3 md:grid-cols-2">
        <div className="card p-4">
          <p className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
            <Clock3 className="size-4 text-brand" aria-hidden />{" "}
            {T("যাত্রার সময়সূচি ও ঘাট", "Schedule & Boarding Jetties")}
          </p>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
            <li>• {T("ছাড়ার স্থান (কক্সবাজার): বিআইডব্লিউটিএ নুনিয়ারছড়া জেটি ঘাট, এয়ারপোর্ট রোড।", "Departure (Cox's Bazar): BIWTA Jetty, Airport Road, Nuniarchhara.")}</li>
            <li>• {T("গন্তব্য (সেন্ট মার্টিন): সেন্ট মার্টিন জেটি ঘাট (~৪.৫ ঘণ্টা সমুদ্রযাত্রা)।", "Arrival (Saint Martin): Saint Martin Jetty Ghat (~4.5 hours crossing).")}</li>
            <li>• {T("রিপোর্টিং সময়: জাহাজ ছাড়ার কমপক্ষে ১ ঘণ্টা আগে ঘাটে উপস্থিত থাকতে হবে।", "Reporting Time: Arrive at the jetty at least 1 hour before departure.")}</li>
          </ul>
        </div>

        <div className="card p-4">
          <p className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
            <ShieldCheck className="size-4 text-brand" aria-hidden />{" "}
            {T("শিশু, আইডি ও স্ট্যান্ডিং টিকিট নীতিমালা", "Child, ID & Standing Ticket Policy")}
          </p>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
            <li>• {T("শিশু নীতিমালা: ৫ বছরের নিচে শিশু ফ্রি; ৫ বছর বা তার বেশি হলে পূর্ণ টিকিট লাগবে।", "Children: Under 5 years travel FREE; ages 5+ require a full ticket.")}</li>
            <li>• {T("আইডি সীমা: একটি NID / পাসপোর্টে একই দিনে সর্বোচ্চ ৫টি টিকিট বুক করা যাবে।", "ID Limit: Maximum 5 tickets per single ID number per sailing day.")}</li>
            <li>• {T("স্ট্যান্ডিং টিকিট: শুধুমাত্র আসা-যাওয়া (Round Trip) প্রযোজ্য; একমুখী স্ট্যান্ডিং নেই।", "Standing Ticket: Strictly Round Trip ONLY — One Way standing is not offered.")}</li>
          </ul>
        </div>

        <div className="card p-4">
          <p className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
            <Ticket className="size-4 text-brand" aria-hidden />{" "}
            {T("বোর্ডিং কাগজপত্র ও কাউন্টার সংগ্রহ", "Boarding Papers & Counter Collection")}
          </p>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
            <li>• {T("বোর্ডিংয়ের সময় মূল NID / পাসপোর্ট, ট্রাভেল পাস ও প্রিন্টেড বোর্ডিং টিকিট সাথে রাখুন।", "Carry your original photo ID (NID/Passport), travel pass & printed boarding ticket.")}</li>
            <li>• {T("কোম্পানি/আবহাওয়ার কারণে যাত্রা বাতিল হলে শতভাগ রিফান্ড প্রদান করা হয়।", "Full refund is provided if the company/authority cancels the sailing.")}</li>
          </ul>
        </div>

        <div className="card flex flex-col justify-between gap-3 bg-[linear-gradient(135deg,#eaf2ff,#ffffff)] p-4 ring-1 ring-brand/15">
          <div>
            <p className="text-sm font-extrabold text-ink">
              {T("টিকিট ও যাত্রা সংক্রান্ত সহায়তা (HANDYO হেল্পলাইন)", "Ticket & Travel Support (HANDYO Helpline)")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {T(`সরাসরি কল বা হোয়াটসঅ্যাপ করুন: ${helpline}`, `Call or WhatsApp directly: ${helpline}`)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={telHref(helpline)} className="btn-primary h-9 px-4 text-xs font-extrabold">
              <Phone className="size-3.5" aria-hidden /> {helpline}
            </a>
            <a
              href={whatsappHref(whatsapp, T("আসসালামু আলাইকুম, ST Nijhum Dwip Cruise-এর শিপ টিকিট সম্পর্কে জানতে চাই।", "Hi, I need info about ST Nijhum Dwip Cruise ship tickets."))}
              target="_blank"
              rel="noreferrer"
              className="btn-soft h-9 px-4 text-xs font-extrabold"
            >
              <MessageCircle className="size-3.5" aria-hidden /> {T("হোয়াটসঅ্যাপ", "WhatsApp")}
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}

function SummaryRow({ k, v, bold = false }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <span className="shrink-0 text-muted-foreground">{k}</span>
      <span className={`text-right ${bold ? "text-base font-extrabold text-brand" : "font-bold text-ink"}`}>{v}</span>
    </div>
  )
}
