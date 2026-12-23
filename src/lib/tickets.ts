import type { Prisma } from "@prisma/client"
import { db } from "./db"
import { AppError } from "./errors"
import { notify, officeIds } from "./notify"
import type { Role } from "./roles"
import { isRoundShipSlug, isStandingShipSlug, SHIP_MAX_ROOMS_PER_BOOKING, SHIP_MAX_TICKETS_PER_ID } from "./ship-meta"

export { isRoundShipSlug, isStandingShipSlug, SHIP_MAX_ROOMS_PER_BOOKING, SHIP_MAX_TICKETS_PER_ID }

/**
 * Ticket stock. An agent (partner) tells us how many tickets of each type
 * they hold; bookings take from that stock and the agent gets the order.
 * When every agent's stock for a type is gone, the type shows "stock out".
 */

/** Categories whose offerings are sold from partner ticket stock. */
export const TICKET_SLUGS = ["saint-martin-ship"]

export const isTicketCategory = (c: { slug: string }) => TICKET_SLUGS.includes(c.slug)

/** How many days ahead customers can book ship tickets by date. */
export const SHIP_BOOKING_DAYS = 60

/** Default per-date website seat allocation across the ship (admin can raise anytime in Settings). */
export const DEFAULT_SHIP_DAILY_LIMIT = 100

/** Departure slot value stored on ship ticket bookings. */
export const SHIP_SLOTS = ["07:00 AM"]

export function shipDailyLimitFrom(settings: Record<string, string> | null | undefined): number {
  const n = Number(settings?.shipDailyLimit ?? DEFAULT_SHIP_DAILY_LIMIT)
  if (!Number.isFinite(n) || n < 1) return DEFAULT_SHIP_DAILY_LIMIT
  return Math.min(5000, Math.floor(n))
}

/**
 * Physical per-date cap per ship class so small cabin/lounge classes cannot
 * oversell on a single sailing day, while the daily total stays within dailyLimit.
 */
export function classDailyCap(slug: string, dailyLimit: number): number {
  if (slug.includes("vvip-room")) return Math.min(2, dailyLimit)
  if (slug.includes("family-lounge")) return Math.min(12, dailyLimit)
  if (slug.includes("vip-lounge")) return Math.min(14, dailyLimit)
  if (slug.includes("royal")) return Math.min(55, dailyLimit)
  if (slug.includes("business")) return Math.min(79, dailyLimit)
  if (slug.includes("standing")) return dailyLimit
  return dailyLimit
}

export type DateSlotSummary = {
  limit: number
  booked: number
  left: number
  /** Quantity booked per offering slug on this date. */
  bySlug: Record<string, number>
}

/**
 * Live per-date seat availability across the website for every requested sailing date.
 * Counts all non-cancelled bookings in TICKET_SLUGS (across branches, since one ship sails per day).
 */
export async function dailyShipSlots(dates: string[], dailyLimit: number): Promise<Record<string, DateSlotSummary>> {
  const uniqueDates = Array.from(new Set(dates.filter(Boolean)))
  if (!uniqueDates.length) return {}
  const rows = await db.serviceBooking.findMany({
    where: {
      OR: [{ visitDate: { in: uniqueDates } }, { checkOut: { in: uniqueDates } }],
      status: { not: "CANCELLED" },
      category: { slug: { in: TICKET_SLUGS } },
    },
    select: { visitDate: true, checkOut: true, quantity: true, offering: { select: { slug: true } } },
  })
  const out: Record<string, DateSlotSummary> = {}
  for (const d of uniqueDates) out[d] = { limit: dailyLimit, booked: 0, left: dailyLimit, bySlug: {} }
  for (const r of rows) {
    const q = Math.max(1, Math.round(r.quantity))
    const going = out[r.visitDate]
    if (going) {
      going.booked += q
      going.bySlug[r.offering.slug] = (going.bySlug[r.offering.slug] ?? 0) + q
    }
    if (r.checkOut && r.checkOut !== r.visitDate) {
      const ret = out[r.checkOut]
      if (ret) {
        ret.booked += q
        ret.bySlug[r.offering.slug] = (ret.bySlug[r.offering.slug] ?? 0) + q
      }
    }
  }
  for (const d of uniqueDates) {
    out[d].left = Math.max(0, dailyLimit - out[d].booked)
  }
  return out
}

/** Offerings that a partner explicitly paused (have PAUSED stock and zero APPROVED stock). */
export async function pausedOfferingIds(offeringIds: string[]): Promise<Set<string>> {
  if (!offeringIds.length) return new Set()
  const rows = await db.ticketStock.findMany({
    where: { offeringId: { in: offeringIds }, status: { in: ["APPROVED", "PAUSED"] }, worker: { approved: true, user: { active: true } } },
    select: { offeringId: true, status: true },
  })
  const hasApproved = new Set<string>()
  const hasPaused = new Set<string>()
  for (const r of rows) {
    if (r.status === "APPROVED") hasApproved.add(r.offeringId)
    else if (r.status === "PAUSED") hasPaused.add(r.offeringId)
  }
  const paused = new Set<string>()
  for (const id of hasPaused) if (!hasApproved.has(id)) paused.add(id)
  return paused
}

/**
 * Enforce the per-date daily seat slot (default 100 seats/date) + class cap, and
 * return the live approved ship partner stock so the booking assigns directly to them.
 */
export async function reserveForDate(offering: { id: string; slug: string }, visitDate: string, n: number, dailyLimit: number, returnDate = "") {
  if (isStandingShipSlug(offering.slug) && (offering.slug.includes("oneway") || !returnDate)) {
    throw new AppError(
      "স্ট্যান্ডিং টিকিট শুধুমাত্র আসা-যাওয়া (Round Trip)-এর জন্য; একমুখী স্ট্যান্ডিং টিকিট নেই। অনুগ্রহ করে ফেরার তারিখ বেছে নিন।",
      "Standing ticket is Round Trip ONLY (not available for One Way). Please select a return date.",
    )
  }
  const paused = await pausedOfferingIds([offering.id])
  if (paused.has(offering.id)) {
    throw new AppError("এই টিকিট ক্লাসটা এখন সাময়িকভাবে বন্ধ আছে। অন্য ক্লাস বেছে নিন।", "This ticket class is temporarily paused. Please pick another class.")
  }
  const checkDates = returnDate && returnDate !== visitDate ? [visitDate, returnDate] : [visitDate]
  const slots = await dailyShipSlots(checkDates, dailyLimit)
  const cap = classDailyCap(offering.slug, dailyLimit)
  for (const d of checkDates) {
    const isReturn = d === returnDate && d !== visitDate
    const slot = slots[d] ?? { limit: dailyLimit, booked: 0, left: dailyLimit, bySlug: {} }
    if (slot.left <= 0) {
      throw new AppError(
        isReturn ? "ফেরার তারিখে সব সিট বুক হয়ে গেছে। অন্য ফেরার তারিখ বেছে নিন।" : "যাওয়ার তারিখে সব সিট বুক হয়ে গেছে। অন্য তারিখ বেছে নিন।",
        isReturn ? "All seats for the return date are booked. Choose another return date." : "All seats for the going date are booked. Choose another date.",
      )
    }
    if (n > slot.left) {
      throw new AppError(
        isReturn ? `ফেরার তারিখে মাত্র ${slot.left}টি সিট খালি আছে।` : `যাওয়ার তারিখে মাত্র ${slot.left}টি সিট খালি আছে। কম সিট দিন বা অন্য তারিখ বেছে নিন।`,
        isReturn ? `Only ${slot.left} seats left on the return date.` : `Only ${slot.left} seats left on the going date. Choose fewer seats or another date.`,
      )
    }
    const classLeft = Math.max(0, cap - (slot.bySlug[offering.slug] ?? 0))
    if (n > classLeft) {
      throw new AppError(
        classLeft <= 0
          ? "এই তারিখে এই ক্লাসের সিট শেষ হয়ে গেছে। অন্য ক্লাস বা তারিখ বেছে নিন।"
          : `এই তারিখে এই ক্লাসে মাত্র ${classLeft}টি বাকি আছে।`,
        classLeft <= 0
          ? "This class is sold out on this date. Pick another class or date."
          : `Only ${classLeft} left in this class on this date.`,
      )
    }
  }

  // Route order straight to the approved ship partner holding live stock for this offering
  // (or matching slug in primary ship branch so Dhaka-branch orders also route to the ship partner).
  let stock = await db.ticketStock.findFirst({
    where: { ...liveStock, offeringId: offering.id },
    include: { worker: { select: { id: true, userId: true, user: { select: { name: true } } } } },
    orderBy: { createdAt: "asc" },
  })
  if (!stock) {
    stock = await db.ticketStock.findFirst({
      where: { ...liveStock, offering: { slug: offering.slug, category: { slug: { in: TICKET_SLUGS } } } },
      include: { worker: { select: { id: true, userId: true, user: { select: { name: true } } } } },
      orderBy: { createdAt: "asc" },
    })
  }
  if (stock) {
    await db.ticketStock.update({ where: { id: stock.id }, data: { sold: { increment: n } } })
  }
  return stock
}

export const STOCK_STATUS_TEXT: Record<string, { bn: string; en: string }> = {
  PENDING: { bn: "অনুমোদনের অপেক্ষায়", en: "Waiting for approval" },
  APPROVED: { bn: "চালু", en: "Live" },
  PAUSED: { bn: "স্টক আউট (বন্ধ)", en: "Stock out (paused)" },
  REJECTED: { bn: "বাতিল", en: "Rejected" },
}

type Viewer = { id: string; role: string; shopId?: string | null; worker?: { id: string; kind?: string } | null }

const liveStock: Prisma.TicketStockWhereInput = { status: "APPROVED", worker: { approved: true, user: { active: true } } }

/**
 * Tickets left per offering id, counting every live agent. An offering no
 * agent has ever stocked is absent from the map: the office sells it directly.
 */
export async function availability(offeringIds: string[]) {
  const rows = await db.ticketStock.findMany({ where: { offeringId: { in: offeringIds }, status: { in: ["APPROVED", "PAUSED"] }, worker: { approved: true, user: { active: true } } }, select: { offeringId: true, qty: true, sold: true, status: true } })
  const left = new Map<string, number>()
  for (const r of rows) left.set(r.offeringId, (left.get(r.offeringId) ?? 0) + (r.status === "APPROVED" ? Math.max(0, r.qty - r.sold) : 0))
  return left
}

/** Take `n` tickets of one type from the first agent who has enough. Returns the stock and its agent. */
export async function reserve(offeringId: string, n: number) {
  const stocks = await db.ticketStock.findMany({ where: { ...liveStock, offeringId }, include: { worker: { select: { id: true, userId: true, user: { select: { name: true } } } } }, orderBy: { createdAt: "asc" } })
  // Nobody has ever stocked this type: the office sells it the usual way.
  if (!(await db.ticketStock.count({ where: { offeringId, status: { in: ["APPROVED", "PAUSED"] }, worker: { approved: true, user: { active: true } } } }))) return null
  const total = stocks.reduce((s, r) => s + Math.max(0, r.qty - r.sold), 0)
  if (!total) throw new AppError("এই টিকিট এখন স্টক আউট। অন্য ক্লাস বেছে নিন বা হেল্পলাইনে কল দিন।", "This ticket is out of stock. Pick another class or call the helpline.")
  // The agent holding the most tickets sells first, so stock spreads across agents.
  const stock = [...stocks].sort((a, b) => (b.qty - b.sold) - (a.qty - a.sold)).find((r) => r.qty - r.sold >= n)
  if (!stock) throw new AppError(`এখন একসাথে সর্বোচ্চ ${Math.max(...stocks.map((r) => r.qty - r.sold))}টা টিকিট আছে।`, `Only ${Math.max(...stocks.map((r) => r.qty - r.sold))} tickets are left together right now.`)
  const updated = await db.ticketStock.updateMany({ where: { id: stock.id, sold: stock.sold }, data: { sold: { increment: n } } })
  if (!updated.count) throw new AppError("টিকিট কাটার সময় স্টক বদলে গেছে, আবার চেষ্টা করুন।", "Stock changed while booking; please try again.")
  return stock
}

/** Give tickets back when a booking is cancelled. */
export async function release(booking: { ticketStockId: string | null; quantity: number }) {
  if (!booking.ticketStockId) return
  const s = await db.ticketStock.findUnique({ where: { id: booking.ticketStockId }, select: { sold: true } })
  if (!s) return
  await db.ticketStock.update({ where: { id: booking.ticketStockId }, data: { sold: Math.max(0, s.sold - booking.quantity) } })
}

/* ---------- partner (agent) ---------- */

export const stockInclude = {
  offering: { select: { id: true, name: true, nameBn: true, price: true, pricing: true, category: { select: { slug: true, name: true, nameBn: true, icon: true, image: true } } } },
  worker: { select: { id: true, businessName: true, user: { select: { name: true, phone: true } } } },
} satisfies Prisma.TicketStockInclude

export async function agentStocks(workerId: string) {
  return db.ticketStock.findMany({ where: { workerId, offering: { active: true } }, include: stockInclude, orderBy: [{ status: "asc" }, { createdAt: "desc" }] })
}

/** Ticket types an agent may stock: every active offering of the ticket categories in their branch. */
export async function ticketOfferings(shopId: string) {
  return db.serviceOffering.findMany({ where: { active: true, category: { shopId, active: true, slug: { in: TICKET_SLUGS } } }, orderBy: { sort: "asc" }, select: { id: true, name: true, nameBn: true, price: true, pricing: true } })
}

export async function addStock(user: Viewer, input: { offeringId: string; qty: number; note: string }, photos: string[]) {
  if (user.role !== "WORKER" || !user.worker || user.worker.kind !== "PARTNER") throw new AppError("শুধু পার্টনার এজেন্ট স্টক দিতে পারেন।", "Only a partner agent can add stock.")
  const worker = await db.workerProfile.findUnique({ where: { id: user.worker.id }, select: { id: true, shopId: true, user: { select: { name: true } } } })
  if (!worker) throw new AppError("পার্টনার পাওয়া যায়নি।", "Partner not found.")
  const offering = await db.serviceOffering.findFirst({ where: { id: input.offeringId, active: true, category: { shopId: worker.shopId, slug: { in: TICKET_SLUGS } } }, select: { id: true, nameBn: true } })
  if (!offering) throw new AppError("এই টিকিটের ধরন পাওয়া যায়নি।", "That ticket type was not found.")
  const qty = Math.floor(input.qty)
  if (!(qty >= 1 && qty <= 5000)) throw new AppError("কতগুলো টিকিট আছে, ১ থেকে ৫০০০-এর মধ্যে লিখুন।", "Enter how many tickets you hold (1 to 5000).")
  const existing = await db.ticketStock.findFirst({ where: { workerId: worker.id, offeringId: offering.id, status: { not: "REJECTED" } } })
  if (existing) throw new AppError("এই ধরনের স্টক আগেই আছে; তালিকা থেকে সংখ্যা বদলান।", "You already stock this type; change the number in the list.")
  const row = await db.ticketStock.create({ data: { shopId: worker.shopId, workerId: worker.id, offeringId: offering.id, qty, note: input.note.trim().slice(0, 300), photos: photos.join(","), status: "PENDING" } })
  await notify(await officeIds(worker.shopId), { kind: "SYSTEM", title: "টিকিট স্টক অনুমোদনের অপেক্ষায়", body: `${worker.user.name} · ${offering.nameBn} · ${qty}টা`, link: "/admin/tickets" })
  return row
}

/** The agent updates how many they hold, or pauses (stock out) / resumes. */
export async function updateStock(user: Viewer, id: string, patch: { qty?: number; toggle?: boolean }) {
  if (user.role !== "WORKER" || !user.worker) throw new AppError("অনুমতি নেই।", "Not allowed.")
  const row = await db.ticketStock.findFirst({ where: { id, workerId: user.worker.id } })
  if (!row) throw new AppError("স্টক পাওয়া যায়নি।", "Stock not found.")
  const data: Prisma.TicketStockUpdateInput = {}
  if (patch.qty != null) {
    const qty = Math.floor(patch.qty)
    if (!(qty >= 0 && qty <= 5000)) throw new AppError("০ থেকে ৫০০০-এর মধ্যে লিখুন।", "Enter 0 to 5000.")
    if (qty < row.sold) throw new AppError(`${row.sold}টা আগেই বিক্রি হয়েছে, তার কমে নামানো যাবে না।`, `${row.sold} are already sold; it cannot go below that.`)
    data.qty = qty
    if (row.status === "REJECTED") { data.status = "PENDING"; data.rejectNote = "" }
  }
  if (patch.toggle) {
    if (row.status !== "APPROVED" && row.status !== "PAUSED") throw new AppError("অনুমোদনের পর চালু/বন্ধ করা যাবে।", "You can pause it once it is approved.")
    data.status = row.status === "APPROVED" ? "PAUSED" : "APPROVED"
  }
  return db.ticketStock.update({ where: { id }, data })
}

/* ---------- office ---------- */

export async function shopStocks(shopId: string | null) {
  return db.ticketStock.findMany({ where: { ...(shopId ? { shopId } : {}), offering: { active: true } }, include: stockInclude, orderBy: [{ status: "asc" }, { createdAt: "desc" }] })
}

export async function reviewStock(user: Viewer & { role: Role }, id: string, decision: "APPROVE" | "REJECT" | "PAUSE" | "RESUME", note = "") {
  if (user.role !== "ADMIN" && user.role !== "OWNER") throw new AppError("অনুমতি নেই।", "Not allowed.")
  const row = await db.ticketStock.findUnique({ where: { id }, include: { worker: { select: { userId: true } }, offering: { select: { nameBn: true } } } })
  if (!row || (user.role !== "OWNER" && user.shopId !== row.shopId)) throw new AppError("স্টক পাওয়া যায়নি।", "Stock not found.")
  const status = decision === "APPROVE" || decision === "RESUME" ? "APPROVED" : decision === "REJECT" ? "REJECTED" : "PAUSED"
  await db.ticketStock.update({ where: { id }, data: { status, rejectNote: decision === "REJECT" ? note.trim() : "" } })
  await notify([row.worker.userId], {
    kind: "SYSTEM",
    title: decision === "APPROVE" ? `টিকিট স্টক অনুমোদিত: ${row.offering.nameBn}` : decision === "REJECT" ? `টিকিট স্টক নাকচ: ${row.offering.nameBn}` : `টিকিট স্টক ${status === "PAUSED" ? "বন্ধ" : "চালু"}: ${row.offering.nameBn}`,
    body: decision === "APPROVE" ? "এখন সাইটে বিক্রি হচ্ছে; অর্ডার আপনার প্যানেলে আসবে।" : decision === "REJECT" ? note.trim() || "অফিস অনুমোদন দেয়নি।" : "",
    link: "/worker/tickets",
  })
}
