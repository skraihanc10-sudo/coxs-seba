"use server"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { run, type ActionState } from "@/lib/action"
import { actor, clientIp, getUser, setSession } from "@/lib/auth"
import { AppError } from "@/lib/errors"
import { normalisePhone } from "@/lib/format"
import { limited } from "@/lib/rate-limit"
import { verifyOtp } from "@/lib/otp"
import { saveDocuments, saveImages } from "@/lib/uploads"
import { db } from "@/lib/db"
import { isRoundShipSlug, isStandingShipSlug, isTicketCategory, SHIP_MAX_ROOMS_PER_BOOKING, SHIP_MAX_TICKETS_PER_ID } from "@/lib/tickets"
import { formatShipBookingNotes, shipRouteLabel, type OtherPassenger, type ShipGender, type ShipRouteDir } from "@/lib/ship-meta"
import { getSettings } from "@/lib/settings"
import { unitLabel } from "@/lib/pricing"
import type { Role } from "@/lib/roles"
import {
  addPhotos,
  answerQuote,
  assignWorker,
  createBooking,
  moveBooking,
  recordPayment,
  reschedule,
  reviewBooking,
  sendQuote,
  setPrice,
  setQuantity,
  setRefundNote,
} from "@/lib/bookings"
import { bookingSchema, formObject, parse, quoteSchema, rescheduleSchema, reviewSchema, shipTicketBookingSchema } from "@/lib/validation"
import { describeCoupon, quoteCoupon } from "@/lib/coupons"
import { currentShop } from "@/lib/shops"
import { getLocale } from "@/lib/auth"
import { customerByPhone } from "./auth"

function code(form: FormData) {
  const value = String(form.get("code") ?? "").trim()
  if (!/^[A-Z]{2,3}-\d{5,8}$/.test(value)) throw new AppError("বুকিং নম্বর ঠিক নেই।", "Bad booking number.")
  return value
}

/**
 * Place a booking. A signed-in customer books directly; a guest must include
 * the OTP they received, which also signs them in.
 */
export async function createBookingAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const input = parse(bookingSchema, formObject(form))
  const phone = normalisePhone(input.phone)
  if (!phone) return { ok: false, error: "সঠিক মোবাইল নম্বর দিন (০১ দিয়ে শুরু, ১১ সংখ্যা)।", at: Date.now() }
  const out: { created?: { code: string }; signedIn?: { id: string; role: string; name: string } } = {}
  const state = await run(async () => {
    limited("booking", await clientIp())
    let customer = await getUser()
    if (customer && customer.role !== "CUSTOMER") {
      throw new AppError("বুকিং দিতে কাস্টমার অ্যাকাউন্টে ঢুকুন।", "Please use a customer account to book.")
    }
    if (!customer) {
      if (!input.otp) throw new AppError("মোবাইলে পাঠানো কোডটা দিন।", "Enter the code we sent to your phone.")
      const verified = await verifyOtp(phone, input.otp)
      customer = { ...(await customerByPhone(verified, input.name || input.contactName)), worker: null, shop: null }
      out.signedIn = customer
    }
    const offRow = await db.serviceOffering.findUnique({ where: { id: input.offeringId }, select: { category: { select: { slug: true } } } })
    const isShipTicket = Boolean(offRow && isTicketCategory(offRow.category))
    const photos = isShipTicket ? await saveDocuments(form.getAll("photos"), 4) : await saveImages(form.getAll("photos"), 4)
    if (isShipTicket && !photos.length) {
      throw new AppError("জাতীয় পরিচয়পত্র (NID) বা পাসপোর্টের ছবি অথবা PDF আপলোড করুন।", "Please upload your NID or Passport photo or PDF.")
    }
    const created = await createBooking(customer, { ...input, phone })
    if (photos.length) await addPhotos({ ...customer, role: "CUSTOMER" }, created.code, "CUSTOMER", photos)
    out.created = created
  })
  if (!state.ok || !out.created) return state
  if (out.signedIn) await setSession(out.signedIn)
  revalidatePath("/services/saint-martin-ship")
  revalidatePath("/", "layout")
  redirect(`/bookings/${out.created.code}?new=1`)
}

export type ShipBookingReceipt = {
  code: string
  offeringName: string
  offeringNameBn: string
  tripType: "round" | "oneway"
  routeLabelBn: string
  routeLabelEn: string
  visitDate: string
  returnDate: string
  quantity: number
  unitLabelBn: string
  unitLabelEn: string
  total: number
  discount: number
  contactName: string
  gender: string
  dob: string
  phone: string
  email: string
  idType: string
  idNumber: string
  otherPassengers: OtherPassenger[]
  counterBn: string
  counterEn: string
  viewHref: string | null
  viewLabelBn: string
  viewLabelEn: string
}

export type ShipBookingActionState = {
  ok: boolean
  error?: string
  receipt?: ShipBookingReceipt
  at?: number
}

/**
 * Direct ST Nijhum Dwip Cruise ticket booking request (mirrors stnijhumdwipship.com):
 * - Zero upfront online payment & zero OTP wall for passengers
 * - Enforces Standing Ticket = Round Trip ONLY + max 5 tickets per ID per day
 * - Works for guests, signed-in customers, and ship partner/staff placing orders for passengers
 *   (never overwrites or hijacks any existing session cookie)
 * - Auto-routes directly to the ST Nijhum Dwip Cruise Partner panel & Admin dashboard
 */
export async function createShipTicketBookingAction(_prev: ShipBookingActionState, form: FormData): Promise<ShipBookingActionState> {
  try {
    const input = parse(shipTicketBookingSchema, formObject(form))
    const phone = normalisePhone(input.phone)
    if (!phone) {
      return { ok: false, error: "সঠিক মোবাইল নম্বর দিন (০১ দিয়ে শুরু, ১১ সংখ্যা)।", at: Date.now() }
    }
    limited("booking", await clientIp())

    const offRow = await db.serviceOffering.findUnique({
      where: { id: input.offeringId },
      include: { category: { select: { id: true, slug: true, shopId: true, active: true } } },
    })
    if (!offRow || !offRow.active || !offRow.category.active || !isTicketCategory(offRow.category)) {
      throw new AppError("এই শিপ টিকিট ক্লাসটা এখন চালু নেই।", "This ship ticket class is currently unavailable.")
    }

    const standing = isStandingShipSlug(offRow.slug)
    const roundOffering = isRoundShipSlug(offRow.slug)
    if (standing && (input.tripType !== "round" || !input.returnDate?.trim())) {
      throw new AppError(
        "স্ট্যান্ডিং টিকিট শুধুমাত্র আসা-যাওয়া (Round Trip)-এর জন্য; একমুখী স্ট্যান্ডিং টিকিট নেই। অনুগ্রহ করে আসা-যাওয়া ও ফেরার তারিখ বেছে নিন।",
        "Standing ticket is Round Trip ONLY (not available for One Way). Please select Round Trip and a return date.",
      )
    }
    if (roundOffering && input.tripType !== "round") {
      throw new AppError("আসা-যাওয়া (Round Trip) ক্লাস সিলেক্ট করা আছে। একমুখী টিকিট নিতে একমুখী ক্লাস বেছে নিন।", "Selected class is Round Trip. Pick a One Way class for one-way travel.")
    }
    if (!roundOffering && input.tripType === "round") {
      throw new AppError("একমুখী (One Way) ক্লাস সিলেক্ট করা আছে। আসা-যাওয়ার জন্য Round Trip ক্লাস বেছে নিন।", "Selected class is One Way. Pick a Round Trip class for round-trip travel.")
    }

    const idDigits = input.idNumber.replace(/[\s-]/g, "")
    if (input.idType === "NID" && !/^(\d{10}|\d{13}|\d{17})$/.test(idDigits)) {
      throw new AppError("জাতীয় পরিচয়পত্র (NID) নম্বর ১০, ১৩ বা ১৭ সংখ্যার হতে হবে।", "NID number must be 10, 13 or 17 digits.")
    }
    if (input.idType === "BIRTH" && !/^\d{10,17}$/.test(idDigits)) {
      throw new AppError("জন্ম নিবন্ধন নম্বর ১০ থেকে ১৭ সংখ্যার হতে হবে।", "Birth Certificate number must be 10 to 17 digits.")
    }
    if (input.idType === "PASSPORT" && !/^[A-Za-z0-9]{5,20}$/.test(idDigits)) {
      throw new AppError("সঠিক পাসপোর্ট নম্বর দিন (৫–২০ অক্ষর বা সংখ্যা)।", "Enter a valid Passport number (5–20 letters/digits).")
    }

    const maxAllowedQty = offRow.pricing === "PER_ROOM" ? SHIP_MAX_ROOMS_PER_BOOKING : SHIP_MAX_TICKETS_PER_ID
    if (input.quantity > maxAllowedQty) {
      throw new AppError(
        offRow.pricing === "PER_ROOM"
          ? `একবারে সর্বোচ্চ ${SHIP_MAX_ROOMS_PER_BOOKING}টি ভিভিআইপি রুম বুক করা যাবে।`
          : `একটি আইডি দিয়ে একই দিনে সর্বোচ্চ ${SHIP_MAX_TICKETS_PER_ID}টি টিকিট বুক করা যায়।`,
        offRow.pricing === "PER_ROOM"
          ? `You can book up to ${SHIP_MAX_ROOMS_PER_BOOKING} VVIP rooms at a time.`
          : `Maximum ${SHIP_MAX_TICKETS_PER_ID} tickets per ID per sailing day.`,
      )
    }

    // Enforce max 5 tickets per single ID number on the same sailing date (matches stnijhumdwipship.com policy).
    if (offRow.pricing !== "PER_ROOM") {
      const sameDayById = await db.serviceBooking.findMany({
        where: {
          visitDate: input.visitDate,
          status: { not: "CANCELLED" },
          category: { slug: "saint-martin-ship" },
          notes: { contains: `IDNumber: ${idDigits}` },
        },
        select: { quantity: true },
      })
      const alreadyOnId = sameDayById.reduce((sum, r) => sum + Math.max(1, Math.round(r.quantity)), 0)
      if (alreadyOnId + input.quantity > SHIP_MAX_TICKETS_PER_ID) {
        const leftForId = Math.max(0, SHIP_MAX_TICKETS_PER_ID - alreadyOnId)
        throw new AppError(
          leftForId <= 0
            ? `এই আইডি নম্বরে (${idDigits}) ${input.visitDate} তারিখে ইতিমধ্যে সর্বোচ্চ ৫টি টিকিট বুক করা হয়েছে।`
            : `এই আইডি নম্বরে ${input.visitDate} তারিখে আরও মাত্র ${leftForId}টি টিকিট বুক করা যাবে (প্রতি আইডিতে সর্বোচ্চ ৫টি)।`,
          leftForId <= 0
            ? `This ID (${idDigits}) already holds the maximum 5 tickets for ${input.visitDate}.`
            : `Only ${leftForId} more ticket(s) can be booked on this ID for ${input.visitDate} (max 5 per ID/day).`,
        )
      }
    }

    const docs = await saveDocuments(form.getAll("photos"), 4)
    if (!docs.length) {
      throw new AppError(
        "জাতীয় পরিচয়পত্র (NID), পাসপোর্ট বা জন্ম নিবন্ধনের ছবি অথবা PDF আপলোড করুন।",
        "Please upload your NID, Passport or Birth Certificate photo or PDF.",
      )
    }

    // Parse & validate other passengers (Step 3 on stnijhumdwipship.com when quantity > 1 for seats).
    let parsedOthers: OtherPassenger[] = []
    if (offRow.pricing !== "PER_ROOM" && input.quantity > 1) {
      try {
        const rawList = JSON.parse(input.otherPassengers || "[]")
        if (Array.isArray(rawList)) {
          parsedOthers = rawList
            .slice(0, input.quantity - 1)
            .map((p: { name?: unknown; gender?: unknown }) => ({
              name: String(p?.name ?? "").trim(),
              gender: (["MALE", "FEMALE", "OTHER"].includes(String(p?.gender ?? "")) ? String(p.gender) : "MALE") as ShipGender,
            }))
        }
      } catch {
        parsedOthers = []
      }
      if (parsedOthers.length < input.quantity - 1 || parsedOthers.some((p) => p.name.length < 2)) {
        throw new AppError(
          "সব সহযাত্রীর পুরো নাম ও লিঙ্গ (Gender) পূরণ করুন।",
          "Please enter the full name and gender of every other passenger.",
        )
      }
    }

    const viewer = await getUser()
    // Logged-in customer uses their own account; guests & ship partner/staff attribute to the passenger phone
    // without touching any session cookie.
    const customer =
      viewer && viewer.role === "CUSTOMER"
        ? viewer
        : await customerByPhone(phone, input.contactName)

    const defaultArea = await db.serviceArea.findFirst({
      where: { shopId: offRow.category.shopId, active: true },
      orderBy: { sort: "asc" },
      select: { id: true },
    })
    if (!defaultArea) {
      throw new AppError("সার্ভিস এলাকা পাওয়া যায়নি। হেল্পলাইনে কল করুন।", "Service area not configured. Please call the helpline.")
    }

    const routeDir: ShipRouteDir = roundOffering ? "round" : input.routeDir === "smToCox" ? "smToCox" : "coxToSm"
    const formattedNotes = formatShipBookingNotes({
      tripType: roundOffering ? "round" : "oneway",
      routeDir,
      gender: input.gender,
      dob: input.dob,
      idType: input.idType,
      idNumber: idDigits,
      nationality: input.nationality?.trim() || "Bangladeshi",
      address: input.address?.trim() || "",
      otherPassengers: parsedOthers,
      userNote: input.notes,
    })

    const created = await createBooking(
      { id: customer.id, name: customer.name },
      {
        offeringId: offRow.id,
        areaId: defaultArea.id,
        addressLine: input.address?.trim() || "HANDYO Ship Ticket Counter",
        landmark: input.email.trim(),
        phone,
        contactName: input.contactName.trim(),
        visitDate: input.visitDate,
        returnDate: roundOffering ? input.returnDate.trim() : "",
        visitSlot: "07:00 AM",
        notes: formattedNotes,
        quantity: input.quantity,
        teamSize: 1,
        days: 1,
        paymentMethod: input.paymentMethod,
        couponCode: input.couponCode,
      },
    )

    if (docs.length) {
      await addPhotos({ id: customer.id, role: "CUSTOMER" }, created.code, "CUSTOMER", docs)
    }

    const coxsSettings = await getSettings("shop_coxs_sadar")
    revalidatePath("/services/saint-martin-ship")
    revalidatePath("/worker")
    revalidatePath("/worker/tickets")
    revalidatePath("/admin/bookings")
    revalidatePath("/", "layout")

    const viewHref =
      viewer?.role === "CUSTOMER"
        ? `/bookings/${created.code}?new=1`
        : viewer?.role === "WORKER"
          ? `/worker/jobs/${created.code}`
          : viewer && ["ADMIN", "OWNER", "SUPPORT"].includes(viewer.role)
            ? `/admin/bookings/${created.code}`
            : null

    return {
      ok: true,
      at: Date.now(),
      receipt: {
        code: created.code,
        offeringName: offRow.name,
        offeringNameBn: offRow.nameBn,
        tripType: roundOffering ? "round" : "oneway",
        routeLabelBn: shipRouteLabel(routeDir, "bn"),
        routeLabelEn: shipRouteLabel(routeDir, "en"),
        visitDate: created.visitDate,
        returnDate: created.checkOut,
        quantity: created.quantity,
        unitLabelBn: unitLabel(created.pricing, "bn"),
        unitLabelEn: unitLabel(created.pricing, "en"),
        total: created.estimatedPrice,
        discount: created.discount,
        contactName: created.contactName,
        gender: input.gender,
        dob: input.dob,
        phone: created.phone,
        email: input.email.trim(),
        idType: input.idType,
        idNumber: idDigits,
        otherPassengers: parsedOthers,
        counterBn: coxsSettings.shipCounterBn,
        counterEn: coxsSettings.shipCounterEn,
        viewHref,
        viewLabelBn: viewer?.role === "WORKER" ? "পার্টনার অর্ডার খুলুন" : viewer?.role === "CUSTOMER" ? "আমার বুকিং দেখুন" : "অ্যাডমিন অর্ডার খুলুন",
        viewLabelEn: viewer?.role === "WORKER" ? "Open in Partner Panel" : viewer?.role === "CUSTOMER" ? "View My Booking" : "Open in Admin Panel",
      },
    }
  } catch (error) {
    const locale = await getLocale()
    if (error instanceof AppError) {
      return { ok: false, error: locale === "bn" ? error.message : error.en, at: Date.now() }
    }
    console.error("[createShipTicketBookingAction]", error)
    return {
      ok: false,
      error: locale === "bn" ? "বুকিং জমা দেওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন বা হেল্পলাইনে কল দিন।" : "Could not submit booking. Please try again or call our helpline.",
      at: Date.now(),
    }
  }
}

/** Wizard: check a coupon before booking. Returns the discount for the given work price. */
export async function checkCouponAction(form: FormData): Promise<{ ok: boolean; discount?: number; label?: string; error?: string }> {
  try {
    const [shop, user, locale] = await Promise.all([currentShop(), getUser(), getLocale()])
    const work = Math.max(0, Math.round(Number(form.get("work") ?? 0)))
    const q = await quoteCoupon(shop.id, String(form.get("code") ?? ""), { categoryId: String(form.get("categoryId") ?? ""), work, customerId: user?.id ?? null })
    return { ok: true, discount: q.discount, label: `${q.coupon.code}: ${describeCoupon(q.coupon, locale)}` }
  } catch (error) {
    if (error instanceof AppError) return { ok: false, error: (await getLocale()) === "bn" ? error.message : error.en }
    return { ok: false, error: "কুপন যাচাই করা যায়নি।" }
  }
}

export async function moveBookingAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const user = await actor(["CUSTOMER", "WORKER", "SUPPORT", "ADMIN", "OWNER"])
    const to = String(form.get("to") ?? "")
    await moveBooking({ ...user, role: user.role as Role }, code(form), to, String(form.get("note") ?? ""))
    revalidatePath("/", "layout")
  })
}

/** Admin override: put a booking on any step of its flow (e.g. a worker phoned in, or a mistake must be undone). */
export async function forceStatusAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const user = await actor(["ADMIN", "OWNER"])
    const to = String(form.get("to") ?? "")
    await moveBooking({ ...user, role: user.role as Role }, code(form), to, String(form.get("note") ?? ""), { force: true })
    revalidatePath("/", "layout")
    return "ধাপ বদলানো হয়েছে।"
  })
}

export async function assignWorkerAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const user = await actor(["SUPPORT", "ADMIN", "OWNER"])
    await assignWorker({ ...user, role: user.role as Role }, code(form), String(form.get("workerId") ?? ""))
    revalidatePath("/", "layout")
    return "কর্মী ঠিক করা হয়েছে।"
  })
}

export async function sendQuoteAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const user = await actor(["WORKER", "SUPPORT", "ADMIN", "OWNER"])
    const input = parse(quoteSchema, formObject(form))
    await sendQuote({ ...user, role: user.role as Role }, input.code, input.amount, input.note)
    revalidatePath("/", "layout")
    return "দাম পাঠানো হয়েছে। কাস্টমার মেনে নিলে জানানো হবে।"
  })
}

export async function answerQuoteAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const user = await actor(["CUSTOMER"])
    await answerQuote({ ...user, role: "CUSTOMER" }, code(form), form.get("answer") === "accept")
    revalidatePath("/", "layout")
  })
}

export async function rescheduleAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const user = await actor(["CUSTOMER", "SUPPORT", "ADMIN", "OWNER"])
    const input = parse(rescheduleSchema, formObject(form))
    await reschedule({ ...user, role: user.role as Role }, input.code, input.visitDate, input.visitSlot)
    revalidatePath("/", "layout")
    return "নতুন সময় সেভ হয়েছে।"
  })
}

export async function reviewAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const user = await actor(["CUSTOMER"])
    const input = parse(reviewSchema, formObject(form))
    await reviewBooking({ ...user, role: "CUSTOMER" }, input.code, input.rating, input.comment)
    revalidatePath("/", "layout")
    return "রিভিউর জন্য ধন্যবাদ!"
  })
}

export async function setQuantityAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const user = await actor(["WORKER", "SUPPORT", "ADMIN", "OWNER"])
    const quantity = Number(form.get("quantity"))
    await setQuantity({ ...user, role: user.role as Role }, code(form), quantity)
    revalidatePath("/", "layout")
    return "পরিমাণ আপডেট হয়েছে।"
  })
}

export async function setPriceAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const user = await actor(["ADMIN", "OWNER"])
    await setPrice({ ...user, role: user.role as Role }, code(form), Number(form.get("finalPrice")), String(form.get("note") ?? ""))
    revalidatePath("/", "layout")
    return "দাম আপডেট হয়েছে।"
  })
}

export async function refundNoteAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const user = await actor(["SUPPORT", "ADMIN", "OWNER"])
    await setRefundNote({ ...user, role: user.role as Role }, code(form), String(form.get("note") ?? ""))
    revalidatePath("/", "layout")
    return "নোট সেভ হয়েছে।"
  })
}

export async function recordPaymentAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const user = await actor(["WORKER", "SUPPORT", "ADMIN", "OWNER"])
    await recordPayment({ ...user, role: user.role as Role }, code(form), String(form.get("method") ?? ""), String(form.get("reference") ?? ""))
    revalidatePath("/", "layout")
    return "পেমেন্ট হিসাবে লেখা হয়েছে।"
  })
}

export async function uploadPhotosAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  return run(async () => {
    const user = await actor(["WORKER", "ADMIN", "OWNER", "CUSTOMER"])
    const kind = String(form.get("kind") ?? "")
    if (kind !== "BEFORE" && kind !== "AFTER" && kind !== "CUSTOMER") throw new AppError("ছবির ধরন ঠিক নেই।", "Bad photo type.")
    const names = await saveImages(form.getAll("photos"))
    if (!names.length) throw new AppError("একটা ছবি বেছে নিন।", "Choose a photo.")
    await addPhotos({ ...user, role: user.role as Role }, code(form), kind, names)
    revalidatePath("/", "layout")
    return "ছবি যোগ হয়েছে।"
  })
}
