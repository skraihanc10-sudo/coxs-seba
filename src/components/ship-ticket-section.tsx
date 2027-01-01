"use client"

import { useActionState, useMemo, useRef, useState, useTransition } from "react"
import Link from "next/link"
import {
  AlertCircle,
  AlertTriangle,
  Anchor,
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  BadgeCheck,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  FileCheck2,
  Info,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Ship,
  Sparkles,
  Ticket,
  Users,
  X,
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
  SHIP_TERMS,
  shipGenderLabel,
  shipIdTypeLabel,
  shipRouteLabel,
  type OtherPassenger,
  type ShipGender,
  type ShipIdType,
  type ShipRouteDir,
  type ShipTripType,
} from "@/lib/ship-meta"
import { DocumentDrop } from "./document-drop"
import { addDaysIso } from "./ship-route-date-box"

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

type WizardStepId = "journey" | "details" | "others" | "review"

const INITIAL_STATE: ShipBookingActionState = { ok: false }

const MONTHS = [
  { v: "01", en: "January", bn: "জানুয়ারি" },
  { v: "02", en: "February", bn: "ফেব্রুয়ারি" },
  { v: "03", en: "March", bn: "মার্চ" },
  { v: "04", en: "April", bn: "এপ্রিল" },
  { v: "05", en: "May", bn: "মে" },
  { v: "06", en: "June", bn: "জুন" },
  { v: "07", en: "July", bn: "জুলাই" },
  { v: "08", en: "August", bn: "আগস্ট" },
  { v: "09", en: "September", bn: "সেপ্টেম্বর" },
  { v: "10", en: "October", bn: "অক্টোবর" },
  { v: "11", en: "November", bn: "নভেম্বর" },
  { v: "12", en: "December", bn: "ডিসেম্বর" },
]

const DOB_YEARS = Array.from({ length: 121 }, (_, i) => String(2026 - i))

function shortClassName(o: Pick<ShipOfferingItem, "name" | "nameBn">, bn: boolean) {
  const full = bn ? o.nameBn : o.name
  const parts = full.split(" · ")
  return parts.length > 1 ? parts.slice(1).join(" · ") : full
}

function classFamilyKey(slug: string) {
  return slug.replace(/-round$|-oneway$/, "")
}

function daysInMonth(year: string, month: string) {
  const y = Number(year) || 2000
  const m = Number(month) || 1
  return new Date(y, m, 0).getDate()
}

function formatDobDisplay(iso: string, locale: Locale) {
  const [y, m, d] = iso.split("-")
  if (!y || !m || !d) return iso
  const mo = MONTHS.find((x) => x.v === m)
  const monLabel = mo ? (locale === "bn" ? mo.bn : mo.en.slice(0, 3)) : m
  return `${Number(d)} ${monLabel} ${y}`
}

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

  // Group all 7 classes cleanly into perforated ticket-stub cards (exact stnijhumdwipship.com order).
  const fareCards = useMemo(() => {
    const oneWayByFamily = new Map(oneWayOfferings.map((o) => [classFamilyKey(o.slug), o]))
    return roundOfferings.map((round) => {
      const standing = isStandingShipSlug(round.slug)
      const oneWay = standing ? null : (oneWayByFamily.get(classFamilyKey(round.slug)) ?? null)
      return {
        key: classFamilyKey(round.slug),
        round,
        oneWay,
        standing,
        isRoom: round.pricing === "PER_ROOM",
      }
    })
  }, [roundOfferings, oneWayOfferings])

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

  // Step-by-step wizard state (3 steps for 1 passenger or VVIP Room; 4 steps for 2–5 seat passengers).
  const [step, setStep] = useState<WizardStepId>("journey")
  const [quantity, setQuantity] = useState(1)
  const [contactName, setContactName] = useState(user?.role === "CUSTOMER" ? user.name : "")
  const [phone, setPhone] = useState(user?.role === "CUSTOMER" ? user.phone : "")
  const [gender, setGender] = useState<ShipGender>("MALE")
  const [dobDay, setDobDay] = useState("")
  const [dobMonth, setDobMonth] = useState("")
  const [dobYear, setDobYear] = useState("")
  const [idType, setIdType] = useState<ShipIdType>("NID")
  const [idNumber, setIdNumber] = useState("")
  const [nidCount, setNidCount] = useState(0)
  const [nationality, setNationality] = useState("Bangladeshi")
  const [address, setAddress] = useState("")
  const [email, setEmail] = useState(user?.role === "CUSTOMER" ? (user.email ?? "") : "")
  const [otherPassengers, setOtherPassengers] = useState<OtherPassenger[]>([])
  const [notes, setNotes] = useState("")
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [payment, setPayment] = useState(payments[0]?.id ?? "CASH")
  const [couponCode, setCouponCode] = useState("")
  const [coupon, setCoupon] = useState<{ code: string; discount: number; label: string } | null>(null)
  const [couponNote, setCouponNote] = useState("")
  const [checkingCoupon, startCheckingCoupon] = useTransition()
  const [clientError, setClientError] = useState("")
  const [formKey, setFormKey] = useState(0)
  const [showAllTerms, setShowAllTerms] = useState(false)
  const [termsModalOpen, setTermsModalOpen] = useState(false)

  const [actionState, formAction, pending] = useActionState(createShipTicketBookingAction, INITIAL_STATE)
  const [dismissedReceiptAt, setDismissedReceiptAt] = useState<number | null>(null)
  const receipt = actionState.ok && actionState.receipt && actionState.at !== dismissedReceiptAt ? actionState.receipt : null

  const isRound = trip === "round"
  const isRoom = activeOffering?.pricing === "PER_ROOM"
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
  const maxPerBooking = isRoom ? SHIP_MAX_ROOMS_PER_BOOKING : SHIP_MAX_TICKETS_PER_ID
  const effectiveMaxQty = Math.max(1, Math.min(maxPerBooking, Math.max(1, activeClassLeft)))
  const safeQty = Math.min(quantity, effectiveMaxQty)
  const hasOtherPassengers = !isRoom && safeQty > 1

  const steps = useMemo<Array<{ id: WizardStepId; label: string }>>(() => {
    const list: Array<{ id: WizardStepId; label: string }> = [
      { id: "journey", label: T("যাত্রা", "Journey") },
      { id: "details", label: T("আপনার তথ্য", "Your details") },
    ]
    if (hasOtherPassengers) {
      list.push({ id: "others", label: T("অন্যান্য যাত্রী", "Other passengers") })
    }
    list.push({ id: "review", label: T("যাচাই করে পাঠান", "Check and send") })
    return list
  }, [hasOtherPassengers, bn])

  const activeStep: WizardStepId = !hasOtherPassengers && step === "others" ? "review" : step
  const currentStepIdx = Math.max(0, steps.findIndex((s) => s.id === activeStep))

  const activeOtherPassengers: OtherPassenger[] = useMemo(() => {
    if (!hasOtherPassengers) return []
    return Array.from({ length: safeQty - 1 }, (_, i) => ({
      name: otherPassengers[i]?.name ?? "",
      gender: otherPassengers[i]?.gender ?? "MALE",
    }))
  }, [hasOtherPassengers, safeQty, otherPassengers])

  const maxDayForDob = daysInMonth(dobYear, dobMonth)
  const clampedDobDay = dobDay && Number(dobDay) > maxDayForDob ? String(maxDayForDob).padStart(2, "0") : dobDay
  const dobIso = dobYear && dobMonth && clampedDobDay ? `${dobYear}-${dobMonth}-${clampedDobDay}` : ""

  const subtotal = (activeOffering?.price ?? 0) * safeQty
  const discount = coupon ? Math.min(coupon.discount, subtotal) : 0
  const payable = Math.max(0, subtotal - discount)

  const scrollToWizard = () => {
    if (formRef.current) {
      formRef.current.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  const handleTripSwitch = (nextTrip: ShipTripType) => {
    setTrip(nextTrip)
    if (nextTrip === "round") {
      setRouteDir("round")
      if (!returnDate || returnDate < goingDate) {
        setReturnDate(addDaysIso(goingDate, 1, maxDate))
      }
      const mapped = selectedSlug.replace("-oneway", "-round")
      const found = roundOfferings.find((o) => o.slug === mapped)
      setSelectedSlug(found?.slug ?? roundOfferings[0]?.slug ?? "")
    } else {
      setRouteDir((prev) => (prev === "smToCox" ? "smToCox" : "coxToSm"))
      // Standing ticket has NO One Way equivalent — fall back cleanly to Delux Chair (One Way).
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

  const handlePickFromFareCard = (card: (typeof fareCards)[number]) => {
    // Standing is strictly Round Trip ONLY; for other classes respect current trip toggle.
    const targetTrip: ShipTripType = card.standing ? "round" : trip
    const targetOffering = targetTrip === "round" ? card.round : (card.oneWay ?? card.round)
    if (targetTrip === "round") {
      setTrip("round")
      setRouteDir("round")
      if (!returnDate || returnDate < goingDate) {
        setReturnDate(addDaysIso(goingDate, 1, maxDate))
      }
    }
    setSelectedSlug(targetOffering.slug)
    const maxForClass = targetOffering.pricing === "PER_ROOM" ? SHIP_MAX_ROOMS_PER_BOOKING : SHIP_MAX_TICKETS_PER_ID
    if (quantity > maxForClass) setQuantity(maxForClass)
    setStep("journey")
    setCoupon(null)
    setCouponNote("")
    setClientError("")
    scrollToWizard()
  }

  const handleSelectOffering = (o: ShipOfferingItem) => {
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
  }

  const updateOtherPassenger = (index: number, patch: Partial<OtherPassenger>) => {
    setOtherPassengers((prev) => {
      const next = Array.from({ length: Math.max(prev.length, index + 1) }, (_, i) => prev[i] ?? { name: "", gender: "MALE" as ShipGender })
      next[index] = { ...next[index], ...patch }
      return next
    })
  }

  function validateStep1(): string | null {
    if (!goingDate) return T("অনুগ্রহ করে যাত্রার তারিখ বেছে নিন।", "Please select a journey date.")
    if (isRound && (!returnDate || returnDate < goingDate)) {
      return T("আসা-যাওয়ার জন্য সঠিক ফেরার তারিখ বেছে নিন।", "Please select a valid return date.")
    }
    if (!activeOffering) return T("অনুগ্রহ করে একটি সিট বা কেবিন ক্লাস বেছে নিন।", "Please choose a seat or cabin class.")
    if (activeClassLeft <= 0) {
      return T("এই তারিখে এই ক্লাসের সিট শেষ হয়ে গেছে। অন্য তারিখ বা ক্লাস বেছে নিন।", "This class is sold out on this date. Pick another date or class.")
    }
    if (isStandingShipSlug(activeOffering.slug) && (!isRound || !returnDate)) {
      return T("স্ট্যান্ডিং টিকিট শুধুমাত্র আসা-যাওয়া (Round Trip)-এর জন্য; ফেরার তারিখ বেছে নিন।", "Standing ticket is Round Trip ONLY. Please choose a return date.")
    }
    return null
  }

  function validateStep2(): string | null {
    if (contactName.trim().length < 2) {
      return T("NID বা পাসপোর্ট অনুযায়ী যাত্রীর পুরো নাম লিখুন।", "Enter your full name as it appears on your NID or passport.")
    }
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ""))) {
      return T("সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (01XXXXXXXXX)।", "Enter a valid 11-digit mobile number (01XXXXXXXXX).")
    }
    if (!dobIso || !/^\d{4}-\d{2}-\d{2}$/.test(dobIso)) {
      return T("অনুগ্রহ করে আপনার জন্ম তারিখ (দিন, মাস ও বছর) বেছে নিন।", "Please select your full date of birth (day, month and year).")
    }
    const cleanId = idNumber.replace(/[\s-]/g, "")
    if (idType === "NID" && !/^(\d{10}|\d{13}|\d{17})$/.test(cleanId)) {
      return T("NID নম্বর ১০, ১৩ বা ১৭ সংখ্যার হতে হবে।", "NID number must be 10, 13 or 17 digits.")
    }
    if (idType === "BIRTH" && !/^\d{10,17}$/.test(cleanId)) {
      return T("জন্ম নিবন্ধন নম্বর ১০ থেকে ১৭ সংখ্যার হতে হবে।", "Birth certificate number must be 10 to 17 digits.")
    }
    if (idType === "PASSPORT" && !/^[A-Za-z0-9]{5,20}$/.test(cleanId)) {
      return T("সঠিক পাসপোর্ট নম্বর দিন (যেমন A01234567)।", "Enter a valid passport number (e.g. A01234567).")
    }
    if (nidCount < 1) {
      return T("পরিচয়পত্রের (NID / পাসপোর্ট / জন্ম নিবন্ধন) সামনের ছবি বা PDF আপলোড করুন।", "Please upload a photo or PDF of the front of your ID.")
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return T("বুকিং কনফার্মেশনের জন্য সঠিক ইমেইল ঠিকানা দিন।", "Please enter a valid e-mail address for booking confirmation.")
    }
    return null
  }

  function validateStep3(): string | null {
    if (!hasOtherPassengers) return null
    for (let i = 0; i < activeOtherPassengers.length; i++) {
      if (activeOtherPassengers[i].name.trim().length < 2) {
        return T(
          `যাত্রী ${num(i + 2, locale)}-এর পুরো নাম লিখুন।`,
          `Please enter the full name of Passenger ${i + 2}.`,
        )
      }
    }
    return null
  }

  function handleNextStep() {
    setClientError("")
    if (activeStep === "journey") {
      const err = validateStep1()
      if (err) return setClientError(err)
      setStep("details")
      scrollToWizard()
      return
    }
    if (activeStep === "details") {
      const err = validateStep2()
      if (err) return setClientError(err)
      setStep(hasOtherPassengers ? "others" : "review")
      scrollToWizard()
      return
    }
    if (activeStep === "others") {
      const err = validateStep3()
      if (err) return setClientError(err)
      setStep("review")
      scrollToWizard()
    }
  }

  function handlePrevStep() {
    setClientError("")
    if (activeStep === "details") setStep("journey")
    else if (activeStep === "others") setStep("details")
    else if (activeStep === "review") setStep(hasOtherPassengers ? "others" : "details")
    scrollToWizard()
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

  function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    setClientError("")
    // If user presses Enter before final step, advance cleanly instead of submitting early.
    if (activeStep !== "review") {
      e.preventDefault()
      handleNextStep()
      return
    }
    const err1 = validateStep1()
    if (err1) {
      e.preventDefault()
      setStep("journey")
      setClientError(err1)
      return
    }
    const err2 = validateStep2()
    if (err2) {
      e.preventDefault()
      setStep("details")
      setClientError(err2)
      return
    }
    const err3 = validateStep3()
    if (err3) {
      e.preventDefault()
      setStep("others")
      setClientError(err3)
      return
    }
    if (!acceptTerms) {
      e.preventDefault()
      setClientError(T("বুকিং পাঠানোর আগে শর্তাবলি পড়ে টিক চিহ্ন দিন।", "Please confirm that you have read and accept the terms and conditions."))
    }
  }

  const activeIdMeta = SHIP_ID_TYPES.find((x) => x.id === idType) ?? SHIP_ID_TYPES[0]
  const displayError = clientError || (!actionState.ok ? actionState.error : "")

  return (
    <div className="space-y-5 md:space-y-8">
      {/* 1. Flagship Hero + YOUR JOURNEY Boarding-Pass Card (1:1 stnijhumdwipship.com inside HANDYO theme) */}
      <section
        aria-labelledby="cat-title"
        className="relative overflow-hidden rounded-2xl bg-navy text-white shadow-[0_20px_50px_rgba(6,21,46,0.26)] ring-1 ring-white/15 md:rounded-[2rem] md:shadow-[0_24px_60px_rgba(6,21,46,0.28)]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shipImage} alt="ST. Nijhum Dwip Cruise" className="absolute inset-0 h-full w-full object-cover" />
        <span
          className="absolute inset-0 bg-[linear-gradient(115deg,rgba(6,21,46,0.92)_0%,rgba(9,35,84,0.78)_52%,rgba(6,21,46,0.72)_100%)]"
          aria-hidden
        />

        <div className="relative grid gap-4 p-3.5 sm:p-5 md:grid-cols-[1.08fr_0.92fr] md:items-center md:gap-6 md:p-8 lg:p-10">
          {/* Left: Official Season & Headline */}
          <div className="space-y-3 md:space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/services"
                className="glass inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold text-white transition hover:bg-white hover:text-ink sm:px-3"
              >
                <ArrowLeft className="size-3.5" aria-hidden /> {T("সব সেবা", "All services")}
              </Link>
              <span className="pill inline-flex items-center gap-1.5 bg-cyan/20 text-[11px] text-cyan ring-1 ring-cyan/40 backdrop-blur-md">
                <BadgeCheck className="size-3.5" aria-hidden />
                {T("ট্যুরিস্ট সিজন ২০২৬–২০২৭", "TOURIST SEASON 2026–2027")}
              </span>
            </div>

            <div>
              <h1 id="cat-title" className="display text-xl leading-[1.12] text-white sm:text-3xl md:text-5xl">
                {T("ST. Nijhum Dwip Cruise", "ST. Nijhum Dwip Cruise")}
              </h1>
              <p className="mt-0.5 text-xs font-bold text-cyan sm:mt-2 sm:text-lg md:text-xl">
                {T("সেন্ট মার্টিন দ্বীপে দ্রুত ও আরামদায়ক সমুদ্রযাত্রা।", "Your fast track to the island.")}
              </p>
              <p className="mt-2 hidden max-w-xl text-sm leading-relaxed text-white/85 sm:block">
                {T(
                  "কক্সবাজার – সেন্ট মার্টিন – কক্সবাজার। অফিসিয়াল পার্টনার এসটি নিঝুম দ্বীপ ক্রুজের আসা-যাওয়া (Round Trip), একমুখী (One Way) এবং এক্সট্রা স্ট্যান্ডিং টিকিট (শুধুমাত্র আসা-যাওয়া) বুক করুন কোনো অগ্রিম অনলাইন পেমেন্ট ছাড়াই।",
                  "Cox's Bazar – Saint Martin – Cox's Bazar. Book official ST. Nijhum Dwip Cruise Round Trip, One Way, or Standing tickets (Round Trip ONLY) online with zero upfront payment.",
                )}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-0.5 sm:gap-2.5 sm:pt-1">
              <button
                type="button"
                onClick={scrollToWizard}
                className="btn-cyan inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold whitespace-nowrap sm:h-12 sm:flex-none sm:gap-2 sm:px-6 sm:text-sm"
              >
                <Ticket className="size-3.5 shrink-0 sm:size-4" aria-hidden /> {T("টিকিট বুক করুন", "Book a ticket")}{" "}
                <ArrowRight className="size-3.5 shrink-0 sm:size-4" aria-hidden />
              </button>
              <a
                href={telHref(helpline)}
                className="glass inline-flex h-10 items-center gap-1 rounded-xl px-2.5 text-xs font-extrabold whitespace-nowrap text-white transition hover:bg-white hover:text-ink sm:h-12 sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Phone className="size-3.5 shrink-0 text-cyan sm:size-4" aria-hidden /> <span className="hidden sm:inline">{helpline}</span><span className="sm:hidden">{T("কল", "Call")}</span>
              </a>
              <a
                href={whatsappHref(
                  whatsapp,
                  T(
                    "আসসালামু আলাইকুম, ST Nijhum Dwip Cruise-এর শিপ টিকিট সম্পর্কে জানতে চাই।",
                    "Hi, I want to book ST. Nijhum Dwip Cruise tickets via HANDYO.",
                  ),
                )}
                target="_blank"
                rel="noreferrer"
                className="glass inline-flex h-10 items-center gap-1 rounded-xl px-2.5 text-xs font-extrabold whitespace-nowrap text-white transition hover:bg-emerald-500 hover:text-white sm:h-12 sm:gap-2 sm:px-4 sm:text-sm"
              >
                <MessageCircle className="size-3.5 shrink-0 text-emerald-300 sm:size-4" aria-hidden /> {T("হোয়াটসঅ্যাপ", "WhatsApp")}
              </a>
            </div>
          </div>

          {/* Right: Crisp White YOUR JOURNEY Boarding-Pass Card (Exact stnijhumdwipship.com layout) */}
          <div className="relative overflow-hidden rounded-2xl bg-white text-ink shadow-[0_18px_40px_rgba(6,21,46,0.28)] ring-1 ring-white/40 sm:rounded-[1.6rem]">
            <div className="p-3.5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-extrabold tracking-[0.12em] text-brand uppercase sm:text-[11px]">
                  {T("আপনার যাত্রা · YOUR JOURNEY", "YOUR JOURNEY")}
                </span>
                <span className="pill bg-emerald-100 text-[10.5px] font-extrabold text-emerald-800 sm:text-[11px]">
                  <Users className="size-3" aria-hidden />{" "}
                  {T(`দৈনিক ${num(dailyLimit, locale)} সিট`, `${dailyLimit} seats / date`)}
                </span>
              </div>

              {/* FROM -> TO */}
              <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:mt-4 sm:gap-3">
                <div>
                  <p className="text-[10px] font-extrabold tracking-[0.1em] text-muted-foreground uppercase">
                    {T("যাত্রা শুরু · FROM", "FROM")}
                  </p>
                  <p className="mt-0.5 text-base font-extrabold leading-tight text-ink sm:text-xl">
                    {T("কক্সবাজার", "Cox's Bazar")}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-muted-foreground sm:text-xs">
                    {T("নুনিয়ারছড়া (BIWTA) ঘাট", "Nuniachora (BIWTA) Ghat")}
                  </p>
                </div>

                <div className="flex flex-col items-center gap-0.5 px-1 sm:gap-1">
                  <span className="grid size-8 place-items-center rounded-full bg-brand-soft text-brand ring-1 ring-brand/20 sm:size-9">
                    <Ship className="size-4" aria-hidden />
                  </span>
                  <span className="text-[10px] font-extrabold text-brand">~4.5h</span>
                </div>

                <div className="text-right">
                  <p className="text-[10px] font-extrabold tracking-[0.1em] text-muted-foreground uppercase">
                    {T("গন্তব্য · TO", "TO")}
                  </p>
                  <p className="mt-0.5 text-base font-extrabold leading-tight text-ink sm:text-xl">
                    {T("সেন্ট মার্টিন", "Saint Martin")}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-muted-foreground sm:text-xs">
                    {T("সেন্ট মার্টিন জেটি ঘাট", "Saint Martin Jetty")}
                  </p>
                </div>
              </div>
            </div>

            {/* Perforated Boarding-Pass Tear Line */}
            <div className="relative flex items-center">
              <span className="size-5 -translate-x-2.5 rounded-full bg-[#0a2352]" aria-hidden />
              <div className="w-full border-t-2 border-dashed border-line" />
              <span className="size-5 translate-x-2.5 rounded-full bg-[#0a2352]" aria-hidden />
            </div>

            <div className="space-y-2.5 p-3.5 sm:space-y-3.5 sm:p-6">
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <div className="rounded-xl bg-canvas px-2.5 py-2 sm:px-3 sm:py-2.5">
                  <p className="text-[10px] font-extrabold tracking-[0.08em] text-muted-foreground uppercase">
                    {T("ছাড়ার সময়", "DEPARTURE")}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-ink sm:text-base">
                    {T("সকাল ৭:০০", "7:00 AM")}
                  </p>
                </div>
                <div className="rounded-xl bg-canvas px-2.5 py-2 sm:px-3 sm:py-2.5">
                  <p className="text-[10px] font-extrabold tracking-[0.08em] text-muted-foreground uppercase">
                    {T("জাহাজ · SHIP", "SHIP")}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-ink sm:text-base">
                    {T("এসি (AC)", "Air-conditioned (AC)")}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-brand-soft/75 px-3 py-2 ring-1 ring-brand/15 sm:px-3.5 sm:py-2.5">
                <div>
                  <p className="text-[10px] font-extrabold tracking-[0.08em] text-brand uppercase">
                    {T("রিপোর্টিং সময়", "REPORTING TIME")}
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-ink sm:text-sm">
                    {T("জাহাজ ছাড়ার কমপক্ষে ১ ঘণ্টা আগে", "At least 1 hour before departure")}
                  </p>
                </div>
                <Clock3 className="size-4 shrink-0 text-brand sm:size-5" aria-hidden />
              </div>

              {/* Live selected-date availability preview */}
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-muted-foreground">
                  {formatDay(goingDate, locale)}
                  {isRound && returnDate ? ` ⇄ ${formatDay(returnDate, locale)}` : ""}
                </span>
                <span
                  className={`pill text-[11px] font-extrabold ${
                    effectiveDayLeft <= 0
                      ? "bg-rose-100 text-rose-700"
                      : effectiveDayLeft <= 20
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {effectiveDayLeft <= 0
                    ? T("সিট শেষ", "Sold out")
                    : T(`${num(effectiveDayLeft, locale)} / ${num(dailyLimit, locale)} সিট খালি`, `${effectiveDayLeft} / ${dailyLimit} seats left`)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Perforated Ticket-Stub Seating Classes & Fares (3-Column Grid matching stnijhumdwipship.com) */}
      <section aria-labelledby="fares-heading" className="space-y-2.5 md:space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2 md:gap-3">
          <div>
            <p className="eyebrow">{T("অফিশিয়াল ভাড়া তালিকা", "OFFICIAL FARES")}</p>
            <h2 id="fares-heading" className="display mt-0.5 text-lg text-ink md:mt-1 md:text-3xl">
              {T("সিট ক্লাস ও ভাড়া", "Seating classes & fares")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              {T(
                "সবগুলো ক্লাসেই সরাসরি অফিশিয়াল রেট। স্ট্যান্ডিং টিকিট শুধুমাত্র আসা-যাওয়া (Round Trip)-এর জন্য।",
                "Official fares across all 7 classes. Standing ticket (৳2,200) is strictly Round Trip ONLY.",
              )}
            </p>
          </div>
          <span className="pill bg-brand-soft text-brand">
            <Anchor className="size-3.5" aria-hidden /> {T("৭টি ক্লাস · অফিশিয়াল রেট", "7 classes · Official fares")}
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {fareCards.map((card) => {
            const label = shortClassName(card.round, bn)
            const activeForCard = activeOffering ? classFamilyKey(activeOffering.slug) === card.key : false
            const previewOffering = card.standing ? card.round : (isRound ? card.round : (card.oneWay ?? card.round))
            const leftCount = classLeftFor(previewOffering)
            const soldOut = previewOffering.paused || leftCount <= 0

            return (
              <article
                key={card.key}
                className={`card card-lift relative flex flex-col overflow-hidden transition ${
                  activeForCard ? "ring-2 ring-brand shadow-[0_14px_34px_rgba(29,78,216,0.16)]" : ""
                } ${soldOut ? "opacity-75" : ""}`}
              >
                {/* Top Stub */}
                <div className="p-4 pb-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold leading-snug text-ink">{label}</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {card.isRoom
                          ? T("প্রাইভেট এসি কেবিন · প্রতি রুম", "Private AC cabin · per room")
                          : card.standing
                            ? T("এক্সট্রা স্ট্যান্ডিং · শুধুমাত্র আসা-যাওয়া", "Standing · Round Trip ONLY")
                            : T("এয়ার-কন্ডিশন্ড (AC) · জনপ্রতি", "Air-conditioned (AC) · per person")}
                      </p>
                    </div>
                    {card.standing ? (
                      <span className="pill shrink-0 bg-amber-100 text-[11px] font-extrabold text-amber-900">
                        <Sparkles className="size-3" aria-hidden /> {T("শুধু আসা-যাওয়া", "Round Trip Only")}
                      </span>
                    ) : (
                      <span
                        className={`pill shrink-0 text-[11px] font-extrabold ${
                          soldOut
                            ? "bg-rose-100 text-rose-700"
                            : leftCount <= 10
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {soldOut
                          ? T("সিট শেষ", "Sold out")
                          : card.isRoom
                            ? T(`${num(leftCount, locale)} রুম`, `${leftCount} rooms`)
                            : T(`${num(leftCount, locale)} সিট`, `${leftCount} seats`)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Perforated Ticket Tear-Line */}
                <div className="relative flex items-center">
                  <span className="size-4 -translate-x-2 rounded-full bg-canvas ring-1 ring-line" aria-hidden />
                  <div className="w-full border-t-2 border-dashed border-line" />
                  <span className="size-4 translate-x-2 rounded-full bg-canvas ring-1 ring-line" aria-hidden />
                </div>

                {/* Fare Grid + Action */}
                <div className="flex flex-1 flex-col justify-between gap-3.5 p-4 pt-3.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-canvas px-3 py-2.5">
                      <p className="text-[10px] font-extrabold tracking-[0.08em] text-muted-foreground uppercase">
                        {T("একমুখী · ONE WAY", "ONE WAY")}
                      </p>
                      {card.oneWay ? (
                        <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                          {taka(card.oneWay.price, locale)}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs font-bold text-rose-600">
                          {T("একমুখী নেই", "Not available")}
                        </p>
                      )}
                    </div>

                    <div
                      className={`rounded-xl px-3 py-2.5 ${
                        card.standing ? "bg-amber-50 ring-1 ring-amber-200" : "bg-brand-soft/65 ring-1 ring-brand/15"
                      }`}
                    >
                      <p
                        className={`text-[10px] font-extrabold tracking-[0.08em] uppercase ${
                          card.standing ? "text-amber-900" : "text-brand"
                        }`}
                      >
                        {card.standing ? T("শুধু আসা-যাওয়া", "ROUND TRIP ONLY") : T("আসা-যাওয়া · ROUND TRIP", "ROUND TRIP")}
                      </p>
                      <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                        {taka(card.round.price, locale)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={soldOut}
                    onClick={() => handlePickFromFareCard(card)}
                    className={`h-10 w-full rounded-xl text-xs font-extrabold transition ${
                      activeForCard ? "btn-primary" : "btn-soft"
                    }`}
                  >
                    {soldOut
                      ? T("অন্য তারিখ বেছে নিন", "Try another date")
                      : activeForCard
                        ? T("সিলেক্ট করা আছে · বুক করুন →", "Selected · Book below →")
                        : T("এই ক্লাস বুক করুন →", "Book this class →")}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* 3. Exact Dynamic 3-Step / 4-Step Booking Wizard (Matches stnijhumdwipship.com/booking 1:1) */}
      <section id="ship-booking-form" ref={formRef} className="scroll-mt-20">
        {receipt ? (
          <div className="card space-y-5 border-2 border-emerald-300 bg-[linear-gradient(135deg,#f0fdf4,#ffffff)] p-5 shadow-[0_20px_48px_rgba(6,78,59,0.12)] md:p-7">
            <div className="flex items-start gap-3.5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                <CheckCircle2 className="size-6" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="pill bg-emerald-100 text-emerald-900">
                  {T("বুকিং রিকোয়েস্ট সফলভাবে পাঠানো হয়েছে!", "Booking Request Sent!")}
                </p>
                <h3 className="display mt-1 text-2xl font-extrabold text-ink">
                  {T(`বুকিং কোড: ${receipt.code}`, `Booking Code: ${receipt.code}`)}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {T(
                    "আমাদের ST Nijhum Dwip পার্টনার ও HANDYO টিম আপনার তথ্য ও NID যাচাই করে ফোন, হোয়াটসঅ্যাপ ও ইমেইলে যোগাযোগ করবে। অনুগ্রহ করে আমাদের টিম যোগাযোগ করার আগে কাউকে কোনো টাকা পাঠাবেন না।",
                    "Our ST. Nijhum Dwip partner & HANDYO team will verify your ID and contact you via Phone, WhatsApp & Email to confirm your seats and payment. Please do not pay anyone before our team contacts you.",
                  )}
                </p>
              </div>
            </div>

            <div className="divide-y divide-line rounded-2xl bg-white p-4 text-sm ring-1 ring-emerald-200">
              <SummaryRow k={T("জাহাজ ও ক্লাস", "Ship & Class")} v={bn ? receipt.offeringNameBn : receipt.offeringName} />
              <SummaryRow k={T("ট্রিপের ধরন", "Trip type")} v={receipt.tripType === "round" ? T("আসা-যাওয়া (Round trip)", "Round trip") : T("একমুখী (One way)", "One way")} />
              <SummaryRow k={T("রুট", "Route")} v={bn ? receipt.routeLabelBn : receipt.routeLabelEn} />
              <SummaryRow
                k={receipt.tripType === "round" ? T("যাওয়ার তারিখ", "Journey date") : T("যাত্রার তারিখ", "Journey date")}
                v={`${formatDay(receipt.visitDate, locale)} · ${T("সকাল ৭:০০ (নুনিয়ারছড়া ঘাট)", "7:00 AM (Nuniachora Ghat)")}`}
              />
              {receipt.returnDate ? (
                <SummaryRow k={T("ফেরার তারিখ", "Return date")} v={formatDay(receipt.returnDate, locale)} />
              ) : null}
              <SummaryRow
                k={T("পরিমাণ", "Quantity")}
                v={`${num(receipt.quantity, locale)} ${bn ? receipt.unitLabelBn : receipt.unitLabelEn}`}
              />
              <SummaryRow
                k={T("প্রধান যাত্রী", "Lead passenger")}
                v={`${receipt.contactName} (${shipGenderLabel(receipt.gender, locale)}) · ${receipt.phone}`}
              />
              {receipt.dob ? <SummaryRow k={T("জন্ম তারিখ", "Date of birth")} v={formatDobDisplay(receipt.dob, locale)} /> : null}
              {receipt.email ? <SummaryRow k={T("ইমেইল", "E-mail")} v={receipt.email} /> : null}
              <SummaryRow
                k={T("পরিচয়পত্র", "ID document")}
                v={`${shipIdTypeLabel(receipt.idType, locale)} · ${receipt.idNumber}`}
              />
              {receipt.otherPassengers.length > 0 ? (
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <span className="shrink-0 text-muted-foreground">{T("অন্যান্য যাত্রী", "Other passengers")}</span>
                  <div className="space-y-1 text-right font-bold text-ink">
                    {receipt.otherPassengers.map((p, idx) => (
                      <p key={idx}>
                        {idx + 2}. {p.name} ({shipGenderLabel(p.gender, locale)})
                      </p>
                    ))}
                  </div>
                </div>
              ) : null}
              <SummaryRow k={T("আনুমানিক মোট ভাড়া", "Estimated total")} v={taka(receipt.total, locale)} bold />
              <SummaryRow k={T("টিকিট সংগ্রহের কাউন্টার", "Ticket pickup counter")} v={bn ? receipt.counterBn : receipt.counterEn} />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href={whatsappHref(
                  whatsapp,
                  [
                    `আসসালামু আলাইকুম, আমি HANDYO-তে ST Nijhum Dwip Cruise-এর টিকিট বুকিং রিকোয়েস্ট পাঠিয়েছি।`,
                    `বুকিং কোড: ${receipt.code}`,
                    `ক্লাস: ${receipt.offeringNameBn}`,
                    `যাত্রা: ${receipt.visitDate}${receipt.returnDate ? ` ⇄ ${receipt.returnDate}` : ""}`,
                    `পরিমাণ: ${receipt.quantity}`,
                    `যাত্রী: ${receipt.contactName} (${receipt.idType}: ${receipt.idNumber})`,
                    ...(receipt.otherPassengers.length
                      ? [`অন্যান্য যাত্রী: ${receipt.otherPassengers.map((p, i) => `${i + 2}. ${p.name}`).join(", ")}`]
                      : []),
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
                  setStep("journey")
                  setNidCount(0)
                  setIdNumber("")
                  setOtherPassengers([])
                  setNotes("")
                  setAcceptTerms(false)
                  setCoupon(null)
                  setCouponCode("")
                }}
                className="btn-ghost h-11 bg-white px-4 text-sm font-bold"
              >
                {T("আরেকটি টিকিট বুক করুন", "Book another ticket")}
              </button>
            </div>
          </div>
        ) : (
          <form
            key={formKey}
            action={formAction}
            onSubmit={handleFormSubmit}
            noValidate
            className="card overflow-hidden shadow-[0_20px_50px_rgba(6,21,46,0.1)]"
          >
            {/* Wizard Top Header + Dynamic 3-Step / 4-Step Progress Bar */}
            <div className="border-b border-line bg-[linear-gradient(135deg,#06152e_0%,#0b2e7a_60%,#1259e8_120%)] px-4 py-3.5 text-white sm:px-5 sm:py-5 md:px-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10.5px] font-extrabold tracking-[0.12em] text-cyan uppercase sm:text-[11px]">
                    {T("ST. NIJHUM DWIP CRUISE · অনলাইন বুকিং", "ST. NIJHUM DWIP CRUISE · BOOK A TICKET")}
                  </p>
                  <h2 className="display mt-0.5 text-lg text-white sm:text-xl md:text-2xl">
                    {T("ধাপে ধাপে টিকিট বুক করুন", "Book a ticket")}
                  </h2>
                </div>
                <span className="pill bg-white/15 text-[11px] text-white ring-1 ring-white/25 sm:text-xs">
                  {T(
                    `ধাপ ${num(currentStepIdx + 1, locale)} / ${num(steps.length, locale)} · ${steps[currentStepIdx]?.label ?? ""}`,
                    `Step ${currentStepIdx + 1} of ${steps.length} · ${steps[currentStepIdx]?.label ?? ""}`,
                  )}
                </span>
              </div>

              {/* Segmented Progress Bar (matches stnijhumdwipship.com exactly) */}
              <div className={`mt-4 grid gap-2 ${steps.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
                {steps.map((s, idx) => {
                  const done = idx < currentStepIdx
                  const current = idx === currentStepIdx
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={idx > currentStepIdx}
                      onClick={() => {
                        if (idx < currentStepIdx) {
                          setClientError("")
                          setStep(s.id)
                        }
                      }}
                      className={`group text-left transition ${idx > currentStepIdx ? "cursor-default" : "cursor-pointer"}`}
                    >
                      <div
                        className={`h-1.5 w-full rounded-full transition-all ${
                          done || current ? "bg-cyan" : "bg-white/25"
                        }`}
                      />
                      <p
                        className={`mt-1.5 flex items-center gap-1 truncate text-[11px] font-bold sm:text-xs ${
                          current ? "text-white" : done ? "text-cyan group-hover:text-white" : "text-white/55"
                        }`}
                      >
                        {done ? <Check className="size-3 shrink-0" aria-hidden /> : <span>{num(idx + 1, locale)}.</span>}
                        <span className="truncate">{s.label}</span>
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Hidden synchronized form values sent to createShipTicketBookingAction */}
            <input type="hidden" name="offeringId" value={activeOffering?.id ?? ""} />
            <input type="hidden" name="tripType" value={trip} />
            <input type="hidden" name="routeDir" value={isRound ? "round" : routeDir} />
            <input type="hidden" name="visitDate" value={goingDate} />
            <input type="hidden" name="returnDate" value={isRound ? returnDate : ""} />
            <input type="hidden" name="quantity" value={safeQty} />
            <input type="hidden" name="gender" value={gender} />
            <input type="hidden" name="dob" value={dobIso} />
            <input type="hidden" name="idType" value={idType} />
            <input type="hidden" name="otherPassengers" value={JSON.stringify(activeOtherPassengers)} />
            <input type="hidden" name="paymentMethod" value={payment} />
            <input type="hidden" name="couponCode" value={coupon?.code ?? ""} />
            <input type="hidden" name="acceptTerms" value={acceptTerms ? "true" : ""} />

            <div className="p-4 sm:p-6 md:p-7">
              {/* ============ STEP 1: JOURNEY ============ */}
              <div className={activeStep === "journey" ? "space-y-5" : "hidden"}>
                {/* Trip Type Radio Cards */}
                <div>
                  <p className="label">{T("ট্রিপের ধরন *", "Trip type *")}</p>
                  <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={T("ট্রিপের ধরন", "Trip type")}>
                    {[
                      {
                        id: "round" as ShipTripType,
                        title: T("আসা-যাওয়া (Round trip)", "Round trip"),
                        sub: T("কক্সবাজার ⇄ সেন্ট মার্টিন · স্ট্যান্ডিং সহ", "Cox's Bazar ⇄ Saint Martin · incl. Standing"),
                      },
                      {
                        id: "oneway" as ShipTripType,
                        title: T("একমুখী (One way)", "One way"),
                        sub: T("একমুখী যাত্রা · স্ট্যান্ডিং টিকিট নেই", "Single direction · Standing not available"),
                      },
                    ].map((opt) => {
                      const on = trip === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => handleTripSwitch(opt.id)}
                          className={`flex items-start gap-2.5 rounded-2xl border-2 p-3.5 text-left transition ${
                            on
                              ? "border-brand bg-brand-soft/65 shadow-[0_6px_18px_rgba(29,78,216,0.12)]"
                              : "border-line bg-white hover:border-brand/40"
                          }`}
                        >
                          <span
                            className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${
                              on ? "border-brand bg-brand text-white" : "border-line bg-white"
                            }`}
                          >
                            {on ? <span className="size-2 rounded-full bg-white" /> : null}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-extrabold text-ink">{opt.title}</span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">{opt.sub}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Route & Dates */}
                <div className="space-y-3 rounded-2xl border border-line bg-canvas/65 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-extrabold text-ink">
                      <MapPin className="size-3.5 text-brand" aria-hidden />
                      {shipRouteLabel(isRound ? "round" : routeDir, locale)}
                    </span>
                    {!isRound ? (
                      <button
                        type="button"
                        onClick={() => setRouteDir((d) => (d === "smToCox" ? "coxToSm" : "smToCox"))}
                        className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-extrabold text-brand hover:bg-brand hover:text-white"
                      >
                        <ArrowRightLeft className="size-3" aria-hidden /> {T("রুট বদলান", "Swap route")}
                      </button>
                    ) : null}
                  </div>

                  <div className={`grid gap-3 ${isRound ? "sm:grid-cols-2" : "grid-cols-1"}`}>
                    <div>
                      <label className="label flex items-center gap-1.5" htmlFor="wizard-going-date">
                        <Calendar className="size-3.5 text-brand" aria-hidden />
                        {T("যাত্রার তারিখ *", "Journey date *")}
                      </label>
                      <input
                        id="wizard-going-date"
                        type="date"
                        value={goingDate}
                        min={minDate}
                        max={maxDate}
                        onChange={(e) => {
                          const v = e.target.value
                          if (!v) return
                          setGoingDate(v)
                          if (isRound && (!returnDate || returnDate < v)) {
                            setReturnDate(addDaysIso(v, 1, maxDate))
                          }
                          setClientError("")
                        }}
                        className="field bg-white"
                        required
                      />
                    </div>

                    {isRound ? (
                      <div>
                        <label className="label flex items-center gap-1.5" htmlFor="wizard-return-date">
                          <Calendar className="size-3.5 text-brand" aria-hidden />
                          {T("ফেরার তারিখ *", "Return date *")}
                        </label>
                        <input
                          id="wizard-return-date"
                          type="date"
                          value={returnDate}
                          min={goingDate || minDate}
                          max={maxDate}
                          onChange={(e) => {
                            setReturnDate(e.target.value)
                            setClientError("")
                          }}
                          className="field bg-white"
                          required
                        />
                      </div>
                    ) : null}
                  </div>

                  {/* Live 100-seat slot indicator */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
                    <span className="font-semibold text-muted-foreground">
                      {isRound && returnDate && returnDate !== goingDate
                        ? T(
                            `যাওয়া: ${num(goingSlot.left, locale)}/${num(dailyLimit, locale)} সিট · ফেরা: ${num(returnSlot.left, locale)}/${num(dailyLimit, locale)} সিট`,
                            `Going: ${goingSlot.left}/${dailyLimit} seats · Return: ${returnSlot.left}/${dailyLimit} seats`,
                          )
                        : T(
                            `প্রতি তারিখে ${num(dailyLimit, locale)} সিট লাইভ স্লট`,
                            `${dailyLimit} live seats available per date`,
                          )}
                    </span>
                    <span
                      className={`pill text-[11px] font-extrabold ${
                        effectiveDayLeft <= 0
                          ? "bg-rose-100 text-rose-700"
                          : effectiveDayLeft <= 20
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {effectiveDayLeft <= 0
                        ? T("সিট শেষ", "Sold out")
                        : T(`${num(effectiveDayLeft, locale)} সিট খালি`, `${effectiveDayLeft} seats left`)}
                    </span>
                  </div>
                </div>

                {/* Seat Class 2-Column Selectable Radio Cards (Exact stnijhumdwipship.com Step 1) */}
                <div>
                  <p className="label">{T("সিট / কেবিন ক্লাস *", "Seat class *")}</p>
                  <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label={T("সিট ক্লাস", "Seat class")}>
                    {visibleOfferings.map((o) => {
                      const left = classLeftFor(o)
                      const disabled = o.paused || left <= 0
                      const selected = activeOffering?.id === o.id
                      const standing = isStandingShipSlug(o.slug)
                      const clsName = shortClassName(o, bn)
                      const room = o.pricing === "PER_ROOM"
                      return (
                        <button
                          key={o.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          disabled={disabled}
                          onClick={() => handleSelectOffering(o)}
                          className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-3.5 text-left transition ${
                            selected && !disabled
                              ? "border-brand bg-brand-soft/65 shadow-[0_6px_18px_rgba(29,78,216,0.12)]"
                              : disabled
                                ? "cursor-not-allowed border-line bg-canvas/60 opacity-55"
                                : "border-line bg-white hover:border-brand/45"
                          }`}
                        >
                          <div className="flex min-w-0 items-start gap-2.5">
                            <span
                              className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${
                                selected && !disabled ? "border-brand bg-brand" : "border-line bg-white"
                              }`}
                            >
                              {selected && !disabled ? <span className="size-2 rounded-full bg-white" /> : null}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-extrabold text-ink">{clsName}</p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                                {standing ? (
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 font-extrabold text-amber-900">
                                    {T("শুধু আসা-যাওয়া", "Round Trip Only")}
                                  </span>
                                ) : null}
                                <span className={disabled ? "font-bold text-rose-600" : "font-semibold text-muted-foreground"}>
                                  {disabled
                                    ? T("সিট শেষ", "Sold out")
                                    : room
                                      ? T(`${num(left, locale)} রুম বাকি`, `${left} rooms left`)
                                      : T(`${num(left, locale)} সিট বাকি`, `${left} seats left`)}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-base font-extrabold text-ink tabular-nums">{taka(o.price, locale)}</p>
                            <p className="text-[11px] font-semibold text-muted-foreground">/{unitLabel(o.pricing, locale)}</p>
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  {!isRound ? (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-950">
                      <p className="flex items-center gap-1.5 font-bold">
                        <Info className="size-4 shrink-0 text-amber-700" aria-hidden />
                        {T(
                          "স্ট্যান্ডিং টিকিট (৳২,২০০) শুধুমাত্র আসা-যাওয়া (Round Trip)-এর জন্য — একমুখী স্ট্যান্ডিং টিকিট নেই।",
                          "Standing ticket (৳2,200) is strictly Round Trip ONLY — not available for One Way.",
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          handleTripSwitch("round")
                          const standingRow = roundOfferings.find((o) => isStandingShipSlug(o.slug))
                          if (standingRow) setSelectedSlug(standingRow.slug)
                        }}
                        className="btn-primary h-8 shrink-0 rounded-lg px-3 text-xs font-extrabold"
                      >
                        {T("আসা-যাওয়া স্ট্যান্ডিং নিন", "Switch to Round Trip Standing")}
                      </button>
                    </div>
                  ) : null}
                </div>

                {/* Number of Passengers Stepper */}
                <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
                  <div>
                    <label className="label">
                      {isRoom
                        ? T("রুমের সংখ্যা * (সর্বোচ্চ ২টি)", "Number of rooms * (max 2)")
                        : T("যাত্রীর সংখ্যা * (১ থেকে ৫ জন)", "Number of passengers * (1 to 5)")}
                    </label>
                    <div className="flex h-12 items-center justify-between rounded-xl border border-line bg-white px-3">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={safeQty <= 1}
                        className="grid size-8 place-items-center rounded-lg bg-canvas text-lg font-extrabold text-ink ring-1 ring-line transition hover:bg-brand-soft disabled:opacity-40"
                        aria-label="Decrease passengers"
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
                        disabled={safeQty >= effectiveMaxQty}
                        className="grid size-8 place-items-center rounded-lg bg-brand text-lg font-extrabold text-white transition hover:brightness-110 disabled:opacity-40"
                        aria-label="Increase passengers"
                      >
                        +
                      </button>
                    </div>
                    {hasOtherPassengers ? (
                      <p className="mt-1.5 text-xs font-bold text-brand">
                        {T(
                          "ধাপ ৩-এ বাকি প্রতিটি যাত্রীর নাম ও লিঙ্গ দিতে হবে।",
                          "Enter the details of every passenger in Step 3.",
                        )}
                      </p>
                    ) : null}
                  </div>

                  {/* Estimated Total Box (Exact stnijhumdwipship.com Step 1) */}
                  <div className="rounded-2xl bg-[linear-gradient(135deg,#eef5ff,#ffffff)] p-4 ring-1 ring-brand/20">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-extrabold tracking-wide text-muted-foreground uppercase">
                        {T("আনুমানিক মোট ভাড়া", "Estimated total")}
                      </span>
                      <span className="text-2xl font-extrabold text-brand tabular-nums">{taka(subtotal, locale)}</span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-ink">
                      {activeOffering ? `${num(safeQty, locale)} × ${taka(activeOffering.price, locale)} · ${shortClassName(activeOffering, bn)}` : ""}
                    </p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                      {T(
                        "এটি একটি আনুমানিক হিসাব এবং সিট এখনো চূড়ান্ত নয়। আমাদের টিম যাচাই করে সিট ও চূড়ান্ত ভাড়া কনফার্ম করবে।",
                        "This is an estimate and seats are not guaranteed. Our team will confirm seats and the final fare.",
                      )}
                    </p>
                  </div>
                </div>

                {/* Max 5 Tickets per ID Banner */}
                <div className="flex items-start gap-2.5 rounded-2xl border border-brand/20 bg-brand-soft/50 px-4 py-3 text-xs leading-relaxed text-ink">
                  <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                  <p>
                    {T(
                      `একটি আইডি নম্বরে একই দিনের জন্য সর্বোচ্চ ৫টি টিকিট বুক করা যায়। বড় গ্রুপের জন্য অনুগ্রহ করে কল করুন: ${helpline}`,
                      `One ID number can hold at most 5 tickets for the same day. If you are travelling in a larger group, please call us on ${helpline}.`,
                    )}
                  </p>
                </div>
              </div>

              {/* ============ STEP 2: YOUR DETAILS (Lead Passenger) ============
                  NOTE: Kept mounted with CSS `hidden` so uploaded NID files inside DocumentDrop NEVER clear! */}
              <div className={activeStep === "details" ? "space-y-5" : "hidden"}>
                <div>
                  <h3 className="text-lg font-extrabold text-ink">
                    {T("প্রধান যাত্রীর তথ্য (আপনার তথ্য)", "Your details")}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {T(
                      "টিকিট ও ট্রাভেল পাস ইস্যু করার জন্য NID বা পাসপোর্ট অনুযায়ী সঠিক তথ্য দিন।",
                      "Enter your details exactly as shown on your NID, passport, or birth certificate.",
                    )}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="ship-contact-name">
                      {T("পুরো নাম (NID / পাসপোর্ট অনুযায়ী) *", "Full name *")}
                    </label>
                    <input
                      id="ship-contact-name"
                      name="contactName"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="field"
                      placeholder={T("যেমন: মোঃ রাহাতুল ইসলাম", "e.g. Md. Rahatul Islam")}
                      maxLength={80}
                    />
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {T("আপনার NID বা পাসপোর্টে যেভাবে লেখা আছে।", "As it appears on your NID or passport.")}
                    </p>
                  </div>

                  <div>
                    <label className="label" htmlFor="ship-phone">
                      {T("মোবাইল / হোয়াটসঅ্যাপ নম্বর *", "Mobile number *")}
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
                    />
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {T("১১ সংখ্যার সচল নম্বর (হোয়াটসঅ্যাপ থাকলে আরও ভালো)।", "11-digit mobile / WhatsApp number.")}
                    </p>
                  </div>
                </div>

                {/* Gender Radio Cards */}
                <div>
                  <p className="label">{T("লিঙ্গ *", "Gender *")}</p>
                  <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label={T("লিঙ্গ", "Gender")}>
                    {SHIP_GENDERS.map((g) => {
                      const on = gender === g.id
                      return (
                        <button
                          key={g.id}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => setGender(g.id)}
                          className={`flex h-11 items-center justify-center gap-2 rounded-xl border-2 text-sm font-extrabold transition ${
                            on
                              ? "border-brand bg-brand-soft text-brand"
                              : "border-line bg-white text-ink hover:border-brand/40"
                          }`}
                        >
                          <span
                            className={`grid size-4 place-items-center rounded-full border-2 ${
                              on ? "border-brand bg-brand" : "border-line bg-white"
                            }`}
                          >
                            {on ? <span className="size-1.5 rounded-full bg-white" /> : null}
                          </span>
                          {bn ? g.bn : g.en}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Date of Birth: Day / Month / Year Dropdowns (Exact match to stnijhumdwipship.com Step 2) */}
                <div>
                  <p className="label">{T("জন্ম তারিখ *", "Date of birth *")}</p>
                  <div className="grid grid-cols-3 gap-2.5">
                    <select
                      aria-label={T("দিন", "Day")}
                      value={clampedDobDay}
                      onChange={(e) => setDobDay(e.target.value)}
                      className="field bg-white"
                    >
                      <option value="">{T("দিন", "Day")}</option>
                      {Array.from({ length: maxDayForDob }, (_, i) => {
                        const v = String(i + 1).padStart(2, "0")
                        return (
                          <option key={v} value={v}>
                            {num(i + 1, locale)}
                          </option>
                        )
                      })}
                    </select>

                    <select
                      aria-label={T("মাস", "Month")}
                      value={dobMonth}
                      onChange={(e) => setDobMonth(e.target.value)}
                      className="field bg-white"
                    >
                      <option value="">{T("মাস", "Month")}</option>
                      {MONTHS.map((m) => (
                        <option key={m.v} value={m.v}>
                          {bn ? m.bn : m.en}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label={T("বছর", "Year")}
                      value={dobYear}
                      onChange={(e) => setDobYear(e.target.value)}
                      className="field bg-white"
                    >
                      <option value="">{T("বছর", "Year")}</option>
                      {DOB_YEARS.map((y) => (
                        <option key={y} value={y}>
                          {bn ? num(Number(y), locale).replace(/,/g, "") : y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Which ID Radio Cards */}
                <div>
                  <p className="label">{T("কোন পরিচয়পত্র? *", "Which ID *")}</p>
                  <div className="grid gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label={T("পরিচয়পত্রের ধরন", "Which ID")}>
                    {SHIP_ID_TYPES.map((t) => {
                      const on = idType === t.id
                      return (
                        <button
                          key={t.id}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => setIdType(t.id)}
                          className={`flex h-11 items-center justify-center gap-2 rounded-xl border-2 px-3 text-xs font-extrabold transition sm:text-sm ${
                            on
                              ? "border-brand bg-brand-soft text-brand"
                              : "border-line bg-white text-ink hover:border-brand/40"
                          }`}
                        >
                          <span
                            className={`grid size-4 shrink-0 place-items-center rounded-full border-2 ${
                              on ? "border-brand bg-brand" : "border-line bg-white"
                            }`}
                          >
                            {on ? <span className="size-1.5 rounded-full bg-white" /> : null}
                          </span>
                          <span className="truncate">{bn ? t.bn : t.en}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* ID Number with dynamic privacy hint */}
                <div>
                  <label className="label" htmlFor="ship-id-number">
                    {bn ? `${activeIdMeta.bn} নম্বর *` : `${activeIdMeta.en} number *`}
                  </label>
                  <input
                    id="ship-id-number"
                    name="idNumber"
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    className="field"
                    placeholder={bn ? activeIdMeta.placeholderBn : activeIdMeta.placeholderEn}
                    maxLength={40}
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {bn ? activeIdMeta.hintBn : activeIdMeta.hintEn}
                  </p>
                </div>

                {/* Photo of the ID (front) — JPG/PNG/WebP/PDF (Always mounted!) */}
                <DocumentDrop
                  name="photos"
                  max={4}
                  required={false}
                  onCountChange={setNidCount}
                  label={T("পরিচয়পত্রের সামনের ছবি বা PDF আপলোড *", "Photo of the ID (front) *")}
                  hint={T(
                    "NID / পাসপোর্ট / জন্ম নিবন্ধনের পরিষ্কার ছবি বা PDF দিন (JPG, PNG, WebP, PDF · সর্বোচ্চ ৪টি ফাইল)",
                    "Upload a clear front photo or PDF of your NID / Passport / Birth certificate (JPG, PNG, WebP, PDF · up to 4 files)",
                  )}
                  note={T(
                    "আপনার পরিচয়পত্র শুধু টিকিট কনফার্মেশন ও ট্রাভেল পাসের জন্য ST Nijhum Dwip পার্টনার ও HANDYO অফিস যাচাই করবে।",
                    "Only used to verify and issue your ticket & travel pass; never shown publicly.",
                  )}
                  choose={T("NID / পাসপোর্ট ছবি বা PDF বেছে নিন", "Choose ID photo or PDF")}
                  empty={T("এখনো কোনো ছবি বা PDF যোগ করা হয়নি", "No ID photo or PDF added yet")}
                />

                {/* Nationality + Email + Optional Address */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="ship-nationality">
                      {T("জাতীয়তা (ঐচ্ছিক)", "Nationality (optional)")}
                    </label>
                    <input
                      id="ship-nationality"
                      name="nationality"
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      className="field"
                      placeholder="Bangladeshi"
                      maxLength={60}
                    />
                  </div>

                  <div>
                    <label className="label" htmlFor="ship-email">
                      {T("ইমেইল *", "E-mail *")}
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
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {T("বুকিং কনফার্মেশনের কপি এই ইমেইলে পাঠানো হবে।", "We will send a copy of your booking confirmation here.")}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="label" htmlFor="ship-address">
                    {T("ঠিকানা (ঐচ্ছিক)", "Address (optional)")}
                  </label>
                  <textarea
                    id="ship-address"
                    name="address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    rows={2}
                    maxLength={300}
                    className="field"
                    placeholder={T("বাসা / রোড / এলাকা / শহর", "House, road, area, city")}
                  />
                </div>
              </div>

              {/* ============ STEP 3: OTHER PASSENGERS (ONLY when quantity > 1 for seat classes) ============ */}
              <div className={activeStep === "others" ? "space-y-4" : "hidden"}>
                <div>
                  <h3 className="text-lg font-extrabold text-ink">
                    {T("অন্যান্য যাত্রী (Other passengers)", "Other passengers")}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {T(
                      "আপনার সাথে ভ্রমণকারী বাকি যাত্রীদের পুরো নাম ও লিঙ্গ লিখুন।",
                      "Enter the full name and gender of each other passenger travelling with you.",
                    )}
                  </p>
                </div>

                <div className="space-y-3.5">
                  {activeOtherPassengers.map((p, idx) => (
                    <div key={idx} className="space-y-3 rounded-2xl border border-line bg-canvas/55 p-4">
                      <p className="text-sm font-extrabold text-brand">
                        {T(`যাত্রী ${num(idx + 2, locale)}`, `Passenger ${idx + 2}`)}
                      </p>

                      <div>
                        <label className="label" htmlFor={`other-passenger-name-${idx}`}>
                          {T("পুরো নাম *", "Full name *")}
                        </label>
                        <input
                          id={`other-passenger-name-${idx}`}
                          value={p.name}
                          onChange={(e) => updateOtherPassenger(idx, { name: e.target.value })}
                          className="field bg-white"
                          placeholder={T("NID / পাসপোর্ট অনুযায়ী পুরো নাম", "Full name as on ID")}
                          maxLength={80}
                        />
                      </div>

                      <div>
                        <p className="label">{T("লিঙ্গ *", "Gender *")}</p>
                        <div className="grid grid-cols-3 gap-2">
                          {SHIP_GENDERS.map((g) => {
                            const on = p.gender === g.id
                            return (
                              <button
                                key={g.id}
                                type="button"
                                onClick={() => updateOtherPassenger(idx, { gender: g.id })}
                                className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border-2 text-xs font-extrabold transition sm:text-sm ${
                                  on
                                    ? "border-brand bg-brand-soft text-brand"
                                    : "border-line bg-white text-ink hover:border-brand/40"
                                }`}
                              >
                                <span
                                  className={`grid size-3.5 place-items-center rounded-full border-2 ${
                                    on ? "border-brand bg-brand" : "border-line bg-white"
                                  }`}
                                >
                                  {on ? <span className="size-1 rounded-full bg-white" /> : null}
                                </span>
                                {bn ? g.bn : g.en}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ============ FINAL STEP: CHECK AND SEND ============ */}
              <div className={activeStep === "review" ? "space-y-5" : "hidden"}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-ink">
                      {T("তথ্য যাচাই করে পাঠান", "Check and send")}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {T(
                        "পাঠানোর আগে আপনার যাত্রা ও যাত্রীদের সব তথ্য একবার মিলিয়ে নিন।",
                        "Review your journey and passenger details before sending your booking.",
                      )}
                    </p>
                  </div>
                </div>

                {/* Booking Details Review Card (Exact stnijhumdwipship.com Step 4) */}
                <div className="overflow-hidden rounded-2xl border border-line bg-white">
                  <div className="flex items-center justify-between gap-2 border-b border-line bg-canvas/70 px-4 py-3">
                    <p className="text-sm font-extrabold text-ink">{T("বুকিংয়ের বিবরণ", "Booking details")}</p>
                    <div className="flex items-center gap-3 text-xs font-extrabold">
                      <button
                        type="button"
                        onClick={() => {
                          setClientError("")
                          setStep("journey")
                        }}
                        className="text-brand hover:underline"
                      >
                        {T("যাত্রা বদলান", "Change")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setClientError("")
                          setStep("details")
                        }}
                        className="text-muted-foreground hover:text-brand hover:underline"
                      >
                        {T("তথ্য এডিট", "Edit details")}
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-line px-4 text-sm">
                    <SummaryRow
                      k={T("যাত্রার তারিখ", "Journey date")}
                      v={`${formatDay(goingDate, locale)} · ${T("সকাল ৭:০০", "7:00 AM")}`}
                    />
                    <SummaryRow
                      k={T("ট্রিপের ধরন", "Trip type")}
                      v={isRound ? T("আসা-যাওয়া (Round trip)", "Round trip") : T("একমুখী (One way)", "One way")}
                    />
                    {isRound && returnDate ? (
                      <SummaryRow k={T("ফেরার তারিখ", "Return date")} v={formatDay(returnDate, locale)} />
                    ) : null}
                    <SummaryRow k={T("রুট", "Route")} v={shipRouteLabel(isRound ? "round" : routeDir, locale)} />
                    <SummaryRow
                      k={T("সিট ক্লাস", "Seat class")}
                      v={
                        activeOffering
                          ? `${shortClassName(activeOffering, bn)} × ${num(safeQty, locale)} ${unitLabel(activeOffering.pricing, locale)}`
                          : ""
                      }
                    />
                    <div className="flex items-start justify-between gap-4 py-2.5">
                      <span className="shrink-0 text-muted-foreground">{T("যাত্রীবৃন্দ", "Passengers")}</span>
                      <div className="space-y-1 text-right font-bold text-ink">
                        <p>
                          1. {contactName} ({shipGenderLabel(gender, locale)})
                        </p>
                        {activeOtherPassengers.map((p, idx) => (
                          <p key={idx}>
                            {idx + 2}. {p.name} ({shipGenderLabel(p.gender, locale)})
                          </p>
                        ))}
                      </div>
                    </div>
                    <SummaryRow k={T("জন্ম তারিখ", "Date of birth")} v={dobIso ? formatDobDisplay(dobIso, locale) : "—"} />
                    <SummaryRow k={T("মোবাইল ও ইমেইল", "Mobile & E-mail")} v={`${phone} · ${email}`} />
                    <SummaryRow
                      k={T("পরিচয়পত্র", "ID document")}
                      v={`${shipIdTypeLabel(idType, locale)} · ${idNumber}`}
                    />
                    <SummaryRow
                      k={T("পরিচয়পত্রের ছবি/PDF", "Photo of ID")}
                      v={T(`${num(nidCount, locale)}টি ফাইল সংযুক্ত ✓`, `${nidCount} file(s) attached ✓`)}
                    />
                    {nationality.trim() ? <SummaryRow k={T("জাতীয়তা", "Nationality")} v={nationality.trim()} /> : null}
                    {address.trim() ? <SummaryRow k={T("ঠিকানা", "Address")} v={address.trim()} /> : null}
                    <SummaryRow
                      k={T("আনুমানিক মোট ভাড়া", "Estimated total")}
                      v={
                        discount
                          ? `${taka(payable, locale)} (${T("ছাড়", "saved")} ${taka(discount, locale)})`
                          : taka(payable, locale)
                      }
                      bold
                    />
                  </div>
                </div>

                {/* Optional Coupon & Payment Preference */}
                <div className="grid gap-3 sm:grid-cols-2">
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
                        className="field h-10 flex-1 bg-white text-sm uppercase"
                        placeholder="HANDYO10"
                        maxLength={20}
                      />
                      <button
                        type="button"
                        onClick={applyCoupon}
                        disabled={checkingCoupon || !couponCode.trim()}
                        className="btn-soft h-10 shrink-0 px-4 text-xs"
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
                    <p className="label">{T("পেমেন্টের মাধ্যম (কনফার্মেশনের পর)", "Preferred payment (after confirmation)")}</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {payments.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPayment(p.id)}
                          className={`h-10 rounded-xl border text-xs font-extrabold transition ${
                            payment === p.id
                              ? "border-brand bg-brand text-white"
                              : "border-line bg-white text-ink hover:border-brand/40"
                          }`}
                        >
                          {bn ? p.labelBn : p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Warm Amber Payment Warning Callout (Exact verbatim match to stnijhumdwipship.com Step 4) */}
                <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-xs leading-relaxed text-amber-950">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-amber-950">
                    <AlertTriangle className="size-4 shrink-0 text-amber-700" aria-hidden />
                    {T("পেমেন্ট নির্দেশনা (Payment)", "Payment")}
                  </p>
                  <p className="mt-1.5">
                    {T(
                      "আমাদের টিম পেমেন্টের ব্যাপারে আপনার সাথে যোগাযোগ করবে। আমাদের টিম যোগাযোগ করার আগে অনুগ্রহ করে কাউকে কোনো টাকা পাঠাবেন না।",
                      "Our team will contact you about payment. Please do not pay anyone before our team contacts you.",
                    )}
                  </p>
                  {shipCounter ? (
                    <p className="mt-1.5 flex items-start gap-1.5 font-bold text-amber-900">
                      <FileCheck2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                      <span>
                        {T("কাউন্টার থেকে টিকিট সংগ্রহ:", "Ticket pickup counter:")} {shipCounter}
                      </span>
                    </p>
                  ) : null}
                </div>

                {/* Note (optional, max 500 chars) */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="label" htmlFor="ship-notes">
                      {T("নোট (ঐচ্ছিক)", "Note (optional)")}
                    </label>
                    <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                      {notes.length}/500
                    </span>
                  </div>
                  <textarea
                    id="ship-notes"
                    name="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    maxLength={500}
                    className="field"
                    placeholder={T("যেমন: জানালার পাশের সিট বা সবাই একসাথে বসতে চাই", "Anything we should know (e.g. seats together, window preference)")}
                  />
                </div>

                {/* Mandatory Terms & Conditions Checkbox */}
                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-canvas/55 p-3.5 transition hover:border-brand/40">
                  <input
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => {
                      setAcceptTerms(e.target.checked)
                      setClientError("")
                    }}
                    className="mt-0.5 size-5 shrink-0 accent-brand"
                  />
                  <span className="text-xs leading-relaxed font-semibold text-ink sm:text-sm">
                    {T("আমি ", "I have read and accept the ")}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        setTermsModalOpen(true)
                      }}
                      className="font-extrabold text-brand underline underline-offset-2 hover:opacity-80"
                    >
                      {T("শর্তাবলি (Terms & Conditions)", "terms and conditions")}
                    </button>
                    {T(" পড়েছি ও মেনে নিচ্ছি, এবং উপরে দেওয়া সব তথ্য সঠিক।", ", and the details are correct.")}
                  </span>
                </label>
              </div>

              {/* Validation / Server Error Alert */}
              {displayError ? (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2 rounded-xl bg-[var(--danger-soft)] px-4 py-3 text-sm font-bold text-danger"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{displayError}</span>
                </div>
              ) : null}

              {/* Step Navigation Footer */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                {currentStepIdx > 0 ? (
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    disabled={pending}
                    className="btn-ghost h-12 px-5 text-sm font-extrabold"
                  >
                    <ArrowLeft className="size-4" aria-hidden /> {T("পেছনে যান", "Back")}
                  </button>
                ) : (
                  <p className="text-xs font-semibold text-muted-foreground">
                    {T("অগ্রিম অনলাইন পেমেন্ট লাগবে না · ফ্রি বুকিং রিকোয়েস্ট", "No upfront online payment · Free booking request")}
                  </p>
                )}

                {activeStep !== "review" ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    disabled={activeStep === "journey" && (!activeOffering || activeClassLeft <= 0)}
                    className="btn-primary h-12 px-7 text-sm font-extrabold"
                  >
                    {T("পরবর্তী ধাপ", "Continue")} <ArrowRight className="size-4" aria-hidden />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={pending || !activeOffering || activeClassLeft <= 0}
                    className="btn-primary h-12 px-7 text-sm font-extrabold disabled:opacity-60"
                  >
                    {pending
                      ? T("বুকিং পাঠানো হচ্ছে…", "Sending booking…")
                      : T(`বুকিং পাঠান · ${taka(payable, locale)}`, `Send booking · ${taka(payable, locale)}`)}
                  </button>
                )}
              </div>
            </div>
          </form>
        )}
      </section>

      {/* 4. How Booking Works (3 Numbered Steps with Dotted Connector — Matched to stnijhumdwipship.com) */}
      <section aria-labelledby="how-ship-works" className="card p-5 md:p-7">
        <p className="eyebrow">{T("সহজ ৩ ধাপ", "3 SIMPLE STEPS")}</p>
        <h2 id="how-ship-works" className="display mt-1 text-2xl text-ink md:text-3xl">
          {T("কীভাবে টিকিট বুকিং কাজ করে", "How booking works")}
        </h2>

        <ol className="relative mt-6 grid gap-5 md:grid-cols-3">
          <span
            className="pointer-events-none absolute top-5 right-16 left-16 hidden border-t-2 border-dashed border-brand/30 md:block"
            aria-hidden
          />
          {[
            {
              title: T("১. অনলাইনে বুক করুন", "Book online"),
              body: T(
                "ট্রিপের ধরন, তারিখ ও সিট ক্লাস বেছে যাত্রীর তথ্য ও NID ছবি/PDF দিয়ে বুকিং রিকোয়েস্ট পাঠান। কোনো অগ্রিম অনলাইন পেমেন্ট নেই।",
                "Choose your trip, dates and seat class, enter passenger details with photo ID, and send your request. No online payment required.",
              ),
            },
            {
              title: T("২. আমরা টিকিট কনফার্ম করি", "We confirm your ticket"),
              body: T(
                "আমাদের ST Nijhum Dwip পার্টনার ও HANDYO টিম আপনার তথ্য যাচাই করে ফোন, হোয়াটসঅ্যাপ ও ইমেইলে সিট ও পেমেন্ট কনফার্ম করবে।",
                "Our ST. Nijhum Dwip partner & HANDYO team check your ID and contact you by Phone, WhatsApp & E-mail to confirm seats and payment.",
              ),
            },
            {
              title: T("৩. জেটি ঘাটে রিপোর্ট করুন", "Report at the jetty"),
              body: T(
                "আমাদের কাউন্টার থেকে টিকিট সংগ্রহ করে জাহাজ ছাড়ার কমপক্ষে ১ ঘণ্টা আগে নুনিয়ারছড়া (BIWTA) ঘাটে উপস্থিত থাকুন।",
                "Collect your ticket from our counter and arrive at Nuniachora (BIWTA) Ghat at least 1 hour before departure with your printed ticket, travel pass & photo ID.",
              ),
            },
          ].map((item, i) => (
            <li key={item.title} className="relative flex flex-col gap-3 rounded-2xl bg-canvas/75 p-4 ring-1 ring-line">
              <span className="step-dot" aria-hidden>
                {num(i + 1, locale)}
              </span>
              <div>
                <h3 className="text-base font-extrabold text-ink">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 5. Good to Know & All 13 Official Terms & Conditions + Questions? Talk to Us (HANDYO Helpline) */}
      <section className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="card p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="eyebrow">{T("জরুরি তথ্য ও শর্তাবলি", "GOOD TO KNOW")}</p>
              <h2 className="display mt-1 text-xl text-ink md:text-2xl">
                {T("ভ্রমণের আগে জেনে নিন (১৩টি শর্ত)", "Good to know & Terms")}
              </h2>
            </div>
            <span className="pill bg-brand-soft text-brand">
              <ShieldCheck className="size-3.5" aria-hidden /> {T("অফিশিয়াল নীতিমালা", "Official policy")}
            </span>
          </div>

          <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-ink sm:text-sm">
            {(showAllTerms ? SHIP_TERMS : SHIP_TERMS.slice(0, 4)).map((term, i) => (
              <li key={i} className="flex items-start gap-2.5 rounded-xl bg-canvas/70 px-3.5 py-2.5">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft text-[11px] font-extrabold text-brand">
                  {num(i + 1, locale)}
                </span>
                <span>{bn ? term.bn : term.en}</span>
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={() => setShowAllTerms((v) => !v)}
            className="btn-soft mt-4 h-10 px-4 text-xs font-extrabold"
          >
            {showAllTerms ? (
              <>
                {T("সংক্ষেপে দেখুন", "Show fewer terms")} <ChevronUp className="size-4" aria-hidden />
              </>
            ) : (
              <>
                {T("সব ১৩টি শর্ত পড়ুন", "Read all 13 terms")} <ChevronDown className="size-4" aria-hidden />
              </>
            )}
          </button>
        </div>

        {/* Questions? Talk to us (HANDYO 01729666003) */}
        <div className="card flex flex-col justify-between gap-5 bg-[linear-gradient(145deg,#06152e_0%,#0b2e7a_60%,#1259e8_120%)] p-5 text-white md:p-6">
          <div className="space-y-3">
            <p className="pill glass inline-flex items-center gap-1.5 text-cyan">
              <Phone className="size-3.5" aria-hidden /> {T("হেল্পলাইন ও সাপোর্ট", "HANDYO SUPPORT")}
            </p>
            <h2 className="display text-2xl text-white">
              {T("কোনো প্রশ্ন আছে? আমাদের সাথে কথা বলুন", "Questions? Talk to us")}
            </h2>
            <p className="text-sm leading-relaxed text-white/85">
              {T(
                "গ্রুপ বুকিং (৫ জনের বেশি), তারিখ পরিবর্তন, বা টিকিট সংগ্রহের যেকোনো সাহায্যের জন্য আমাদের হেল্পলাইনে কল বা হোয়াটসঅ্যাপ করুন।",
                "Need help with group bookings (5+ passengers), dates, or ticket pickup? Call or WhatsApp our HANDYO support team.",
              )}
            </p>

            <div className="space-y-2 rounded-2xl bg-white/10 p-3.5 text-xs text-white/90 ring-1 ring-white/15">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-cyan" aria-hidden />
                <span>
                  <strong className="text-white">{T("জেটি ঘাট:", "Departure Jetty:")}</strong>{" "}
                  {T("বিআইডব্লিউটিএ নুনিয়ারছড়া ঘাট, এয়ারপোর্ট রোড, কক্সবাজার।", "BIWTA Nuniachora Ghat, Airport Road, Cox's Bazar.")}
                </span>
              </p>
              {shipCounter ? (
                <p className="flex items-start gap-2">
                  <Ticket className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden />
                  <span>
                    <strong className="text-white">{T("টিকিট কাউন্টার:", "Ticket Counter:")}</strong> {shipCounter}
                  </span>
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-2.5">
            <a href={telHref(helpline)} className="btn-cyan flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold">
              <Phone className="size-4" aria-hidden /> {T(`কল করুন · ${helpline}`, `Call ${helpline}`)}
            </a>
            <a
              href={whatsappHref(
                whatsapp,
                T(
                  "আসসালামু আলাইকুম, ST Nijhum Dwip Cruise-এর শিপ টিকিট সম্পর্কে জানতে চাই।",
                  "Hi, I have a question about ST. Nijhum Dwip Cruise ship tickets.",
                ),
              )}
              target="_blank"
              rel="noreferrer"
              className="glass flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-extrabold text-white transition hover:bg-emerald-500"
            >
              <MessageCircle className="size-4 text-emerald-300" aria-hidden />{" "}
              {T(`WhatsApp · ${whatsapp}`, `WhatsApp ${whatsapp}`)}
            </a>
          </div>
        </div>
      </section>

      {/* Accessible Terms & Conditions Modal (triggered from Step 4 checkbox link) */}
      {termsModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ship-terms-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm"
          onClick={() => setTermsModalOpen(false)}
        >
          <div
            className="card max-h-[85vh] w-full max-w-2xl overflow-hidden bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-line bg-navy px-5 py-4 text-white">
              <h3 id="ship-terms-modal-title" className="text-base font-extrabold">
                {T("ST. Nijhum Dwip Cruise — শর্তাবলি (Terms & Conditions)", "ST. Nijhum Dwip Cruise — Terms & Conditions")}
              </h3>
              <button
                type="button"
                onClick={() => setTermsModalOpen(false)}
                aria-label="Close"
                className="grid size-8 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
              >
                <X className="size-4" />
              </button>
            </div>
            <ol className="max-h-[60vh] space-y-2.5 overflow-y-auto p-5 text-sm leading-relaxed text-ink">
              {SHIP_TERMS.map((term, i) => (
                <li key={i} className="flex items-start gap-2.5 rounded-xl bg-canvas/70 px-3.5 py-2.5">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-extrabold text-brand">
                    {num(i + 1, locale)}
                  </span>
                  <span>{bn ? term.bn : term.en}</span>
                </li>
              ))}
            </ol>
            <div className="flex items-center justify-end gap-2 border-t border-line bg-canvas/50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => {
                  setAcceptTerms(true)
                  setTermsModalOpen(false)
                  setClientError("")
                }}
                className="btn-primary h-10 px-5 text-xs font-extrabold"
              >
                {T("শর্তাবলি মেনে নিচ্ছি", "I accept the terms")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function SummaryRow({ k, v, bold = false }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="shrink-0 text-muted-foreground">{k}</span>
      <span className={`text-right ${bold ? "text-base font-extrabold text-brand" : "font-bold text-ink"}`}>{v}</span>
    </div>
  )
}
