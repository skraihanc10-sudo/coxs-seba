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
import { isTicketCategory } from "@/lib/tickets"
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
import { bookingSchema, formObject, parse, quoteSchema, rescheduleSchema, reviewSchema } from "@/lib/validation"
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
