/**
 * Idempotent production-safe sync for ST Nijhum Dwip Cruise offerings,
 * Standing Ticket (Round Trip ONLY), and the dedicated ST Nijhum Dwip Cruise
 * partner account + APPROVED TicketStock for all 13 offerings.
 *
 * Usage:
 *   node scripts/sync-st-nijhum-ship.mjs
 *   SHIP_PARTNER_PASSWORD="..." node scripts/sync-st-nijhum-ship.mjs
 */
import { randomBytes } from "node:crypto"
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const db = new PrismaClient()

const CATEGORY_BLURB_BN =
  "কক্সবাজার (বিআইডব্লিউটিএ নুনিয়ারছড়া ঘাট) ⇄ সেন্ট মার্টিন — অফিশিয়াল পার্টনার এসটি নিঝুম দ্বীপ ক্রুজ (ST Nijhum Dwip Cruise)-এর আসা-যাওয়া (Round Trip), একমুখী (One Way) এবং এক্সট্রা স্ট্যান্ডিং টিকিট (শুধুমাত্র আসা-যাওয়া)। কোনো অগ্রিম অনলাইন পেমেন্ট ছাড়াই বুকিং রিকোয়েস্ট জমা দিন — আমাদের টিম NID যাচাই করে হোয়াটসঅ্যাপ ও ইমেইলে কনফার্ম করবে।"
const CATEGORY_BLURB_EN =
  "Cox's Bazar (BIWTA Nuniarchhara Jetty) ⇄ Saint Martin on official partner ST Nijhum Dwip Cruise. Book Round Trip, One Way, or Standing Ticket (Round Trip ONLY) at official fares with zero upfront online payment — our team verifies your ID and confirms via WhatsApp & Email."

const OFFERINGS = [
  {
    slug: "nijhum-dwip-standing-round",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (শুধুমাত্র আসা-যাওয়া) · স্ট্যান্ডিং টিকিট (ওপেন ডেক)",
    name: "ST Nijhum Dwip Cruise (Round Trip Only) · Standing Ticket (Open Deck)",
    detailBn: "কক্সবাজার – সেন্ট মার্টিন – কক্সবাজার (শুধুমাত্র আসা-যাওয়া · একমুখী স্ট্যান্ডিং টিকিট নেই)। ওপেন ডেক স্ট্যান্ডিং টিকিট।",
    detail: "Cox's Bazar – Saint Martin – Cox's Bazar (Round Trip ONLY · One Way not available). Open-deck standing ticket.",
    pricing: "PER_PERSON",
    price: 2500,
    durationMin: 600,
    sort: 0,
  },
  {
    slug: "nijhum-dwip-deluxe-round",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (আসা-যাওয়া) · ডিলাক্স চেয়ার (এসি)",
    name: "ST Nijhum Dwip Cruise (Round Trip) · Deluxe Chair (AC)",
    detailBn: "কক্সবাজার – সেন্ট মার্টিন – কক্সবাজার (আসা-যাওয়া), এসি ডিলাক্স চেয়ার। মোট সিট ১৮২টি। একমুখী ৳২,০০০।",
    detail: "Cox's Bazar – Saint Martin – Cox's Bazar (Round Trip), AC Deluxe Chair. 182 seats. One Way ৳2,000.",
    pricing: "PER_PERSON",
    price: 3600,
    durationMin: 600,
    sort: 1,
  },
  {
    slug: "nijhum-dwip-business-round",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (আসা-যাওয়া) · বিজনেস ক্লাস (এসি)",
    name: "ST Nijhum Dwip Cruise (Round Trip) · Business Class (AC)",
    detailBn: "কক্সবাজার – সেন্ট মার্টিন – কক্সবাজার (আসা-যাওয়া), এসি বিজনেস ক্লাস সিট। মোট সিট ৭৯টি। একমুখী ৳২,৫০০।",
    detail: "Cox's Bazar – Saint Martin – Cox's Bazar (Round Trip), AC Business Class seating. 79 seats. One Way ৳2,500.",
    pricing: "PER_PERSON",
    price: 4500,
    durationMin: 600,
    sort: 2,
  },
  {
    slug: "nijhum-dwip-royal-round",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (আসা-যাওয়া) · রয়্যাল ক্লাস (এসি)",
    name: "ST Nijhum Dwip Cruise (Round Trip) · Royal Class (AC)",
    detailBn: "কক্সবাজার – সেন্ট মার্টিন – কক্সবাজার (আসা-যাওয়া), এসি রয়্যাল ক্লাস সিট। মোট সিট ৫৫টি। একমুখী ৳২,৭০০।",
    detail: "Cox's Bazar – Saint Martin – Cox's Bazar (Round Trip), AC Royal Class seating. 55 seats. One Way ৳2,700.",
    pricing: "PER_PERSON",
    price: 5000,
    durationMin: 600,
    sort: 3,
  },
  {
    slug: "nijhum-dwip-family-lounge-round",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (আসা-যাওয়া) · ফ্যামিলি লাউঞ্জ (এসি)",
    name: "ST Nijhum Dwip Cruise (Round Trip) · Family Lounge (AC)",
    detailBn: "কক্সবাজার – সেন্ট মার্টিন – কক্সবাজার (আসা-যাওয়া), এসি ফ্যামিলি লাউঞ্জ। মোট সিট ১২টি। একমুখী ৳৩,০০০।",
    detail: "Cox's Bazar – Saint Martin – Cox's Bazar (Round Trip), AC Family Lounge. 12 seats. One Way ৳3,000.",
    pricing: "PER_PERSON",
    price: 5500,
    durationMin: 600,
    sort: 4,
  },
  {
    slug: "nijhum-dwip-vip-lounge-round",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (আসা-যাওয়া) · ভিআইপি লাউঞ্জ (এসি)",
    name: "ST Nijhum Dwip Cruise (Round Trip) · VIP Lounge (AC)",
    detailBn: "কক্সবাজার – সেন্ট মার্টিন – কক্সবাজার (আসা-যাওয়া), এসি ভিআইপি লাউঞ্জ। মোট সিট ১৪টি। একমুখী ৳৩,০০০।",
    detail: "Cox's Bazar – Saint Martin – Cox's Bazar (Round Trip), AC VIP Lounge. 14 seats. One Way ৳3,000.",
    pricing: "PER_PERSON",
    price: 5500,
    durationMin: 600,
    sort: 5,
  },
  {
    slug: "nijhum-dwip-vvip-room-round",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (আসা-যাওয়া) · ভিভিআইপি রুম (এসি)",
    name: "ST Nijhum Dwip Cruise (Round Trip) · VVIP Room (AC)",
    detailBn: "কক্সবাজার – সেন্ট মার্টিন – কক্সবাজার (আসা-যাওয়া), প্রাইভেট এসি ভিভিআইপি রুম (অ্যাটাচড বাথরুম)। মোট রুম ২টি। একমুখী ৳১১,০০০।",
    detail: "Cox's Bazar – Saint Martin – Cox's Bazar (Round Trip), private AC VVIP Room with attached washroom. 2 rooms total. One Way ৳11,000.",
    pricing: "PER_ROOM",
    price: 18000,
    durationMin: 600,
    sort: 6,
  },
  {
    slug: "nijhum-dwip-deluxe-oneway",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (একমুখী) · ডিলাক্স চেয়ার (এসি)",
    name: "ST Nijhum Dwip Cruise (One Way) · Deluxe Chair (AC)",
    detailBn: "কক্সবাজার ↔ সেন্ট মার্টিন (একমুখী ট্রিপ), এসি ডিলাক্স চেয়ার। মোট সিট ১৮২টি।",
    detail: "Cox's Bazar ↔ Saint Martin (One Way trip), AC Deluxe Chair. 182 seats.",
    pricing: "PER_PERSON",
    price: 2000,
    durationMin: 300,
    sort: 7,
  },
  {
    slug: "nijhum-dwip-business-oneway",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (একমুখী) · বিজনেস ক্লাস (এসি)",
    name: "ST Nijhum Dwip Cruise (One Way) · Business Class (AC)",
    detailBn: "কক্সবাজার ↔ সেন্ট মার্টিন (একমুখী ট্রিপ), এসি বিজনেস ক্লাস সিট। মোট সিট ৭৯টি।",
    detail: "Cox's Bazar ↔ Saint Martin (One Way trip), AC Business Class seating. 79 seats.",
    pricing: "PER_PERSON",
    price: 2500,
    durationMin: 300,
    sort: 8,
  },
  {
    slug: "nijhum-dwip-royal-oneway",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (একমুখী) · রয়্যাল ক্লাস (এসি)",
    name: "ST Nijhum Dwip Cruise (One Way) · Royal Class (AC)",
    detailBn: "কক্সবাজার ↔ সেন্ট মার্টিন (একমুখী ট্রিপ), এসি রয়্যাল ক্লাস সিট। মোট সিট ৫৫টি।",
    detail: "Cox's Bazar ↔ Saint Martin (One Way trip), AC Royal Class seating. 55 seats.",
    pricing: "PER_PERSON",
    price: 2700,
    durationMin: 300,
    sort: 9,
  },
  {
    slug: "nijhum-dwip-family-lounge-oneway",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (একমুখী) · ফ্যামিলি লাউঞ্জ (এসি)",
    name: "ST Nijhum Dwip Cruise (One Way) · Family Lounge (AC)",
    detailBn: "কক্সবাজার ↔ সেন্ট মার্টিন (একমুখী ট্রিপ), এসি ফ্যামিলি লাউঞ্জ। মোট সিট ১২টি।",
    detail: "Cox's Bazar ↔ Saint Martin (One Way trip), AC Family Lounge. 12 seats.",
    pricing: "PER_PERSON",
    price: 3000,
    durationMin: 300,
    sort: 10,
  },
  {
    slug: "nijhum-dwip-vip-lounge-oneway",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (একমুখী) · ভিআইপি লাউঞ্জ (এসি)",
    name: "ST Nijhum Dwip Cruise (One Way) · VIP Lounge (AC)",
    detailBn: "কক্সবাজার ↔ সেন্ট মার্টিন (একমুখী ট্রিপ), এসি ভিআইপি লাউঞ্জ। মোট সিট ১৪টি।",
    detail: "Cox's Bazar ↔ Saint Martin (One Way trip), AC VIP Lounge. 14 seats.",
    pricing: "PER_PERSON",
    price: 3000,
    durationMin: 300,
    sort: 11,
  },
  {
    slug: "nijhum-dwip-vvip-room-oneway",
    nameBn: "এসটি নিঝুম দ্বীপ ক্রুজ (একমুখী) · ভিভিআইপি রুম (এসি)",
    name: "ST Nijhum Dwip Cruise (One Way) · VVIP Room (AC)",
    detailBn: "কক্সবাজার ↔ সেন্ট মার্টিন (একমুখী ট্রিপ), প্রাইভেট এসি ভিভিআইপি রুম (অ্যাটাচড বাথরুম)। মোট রুম ২টি।",
    detail: "Cox's Bazar ↔ Saint Martin (One Way trip), private AC VVIP Room with attached washroom. 2 rooms total.",
    pricing: "PER_ROOM",
    price: 11000,
    durationMin: 300,
    sort: 12,
  },
]

const PARTNER_EMAIL = "nijhumdwip@handyo.bd"
const PARTNER_PHONE = "01325061709"

async function main() {
  const categories = await db.serviceCategory.findMany({
    where: { slug: "saint-martin-ship" },
    include: { shop: { select: { id: true, slug: true } } },
  })
  if (!categories.length) {
    throw new Error("saint-martin-ship category not found")
  }

  const activeSlugs = new Set(OFFERINGS.map((o) => o.slug))
  let coxsCategoryId = ""
  let coxsShopId = ""
  const coxsOfferingIds = []

  for (const cat of categories) {
    await db.serviceCategory.update({
      where: { id: cat.id },
      data: {
        blurbBn: CATEGORY_BLURB_BN,
        blurb: CATEGORY_BLURB_EN,
        image: "/services/st-nijhum-dwip-ship.jpg",
        active: true,
      },
    })

    // Deactivate legacy non-ST-Nijhum-Dwip offerings safely (preserves booking FKs).
    await db.serviceOffering.updateMany({
      where: { categoryId: cat.id, slug: { notIn: Array.from(activeSlugs) } },
      data: { active: false },
    })

    for (const o of OFFERINGS) {
      const row = await db.serviceOffering.upsert({
        where: { categoryId_slug: { categoryId: cat.id, slug: o.slug } },
        update: {
          name: o.name,
          nameBn: o.nameBn,
          detail: o.detail,
          detailBn: o.detailBn,
          pricing: o.pricing,
          price: o.price,
          durationMin: o.durationMin,
          sort: o.sort,
          active: true,
        },
        create: {
          categoryId: cat.id,
          slug: o.slug,
          name: o.name,
          nameBn: o.nameBn,
          detail: o.detail,
          detailBn: o.detailBn,
          pricing: o.pricing,
          price: o.price,
          minQty: 1,
          durationMin: o.durationMin,
          sort: o.sort,
          active: true,
        },
      })
      if (cat.shop.slug === "coxs-bazar") {
        coxsCategoryId = cat.id
        coxsShopId = cat.shop.id
        coxsOfferingIds.push({ id: row.id, slug: row.slug })
      }
    }
    console.log(`Synced ${OFFERINGS.length} ST Nijhum Dwip offerings for branch: ${cat.shop.slug}`)
  }

  if (!coxsShopId || !coxsCategoryId) {
    throw new Error("coxs-bazar shop category missing")
  }

  // Ensure ST Nijhum Dwip Cruise official partner account exists and is active.
  const rawPassword = process.env.SHIP_PARTNER_PASSWORD?.trim() || ""
  const passwordHash = rawPassword ? await bcrypt.hash(rawPassword, 10) : null

  let user = await db.user.findUnique({ where: { email: PARTNER_EMAIL } })
  if (!user) {
    const generated = rawPassword || randomBytes(12).toString("base64url")
    const fallbackHash = passwordHash ?? (await bcrypt.hash(generated, 10))
    const phoneInUse = await db.user.findUnique({ where: { phone: PARTNER_PHONE } })
    user = await db.user.create({
      data: {
        email: PARTNER_EMAIL,
        phone: phoneInUse ? null : PARTNER_PHONE,
        name: "ST Nijhum Dwip Cruise",
        role: "WORKER",
        shopId: coxsShopId,
        active: true,
        passwordHash: fallbackHash,
      },
    })
    console.log(`Created partner user: ${user.email}`)
  } else {
    user = await db.user.update({
      where: { id: user.id },
      data: {
        name: "ST Nijhum Dwip Cruise",
        role: "WORKER",
        shopId: coxsShopId,
        active: true,
        ...(passwordHash ? { passwordHash } : {}),
      },
    })
    console.log(`Updated partner user: ${user.email}${passwordHash ? " (password refreshed)" : ""}`)
  }

  let profile = await db.workerProfile.findUnique({ where: { userId: user.id } })
  if (!profile) {
    profile = await db.workerProfile.create({
      data: {
        userId: user.id,
        shopId: coxsShopId,
        kind: "PARTNER",
        approved: true,
        autoAssign: true,
        officeList: true,
        businessName: "ST Nijhum Dwip Cruise",
        idType: "NID",
        nid: "19901325061709001",
      },
    })
    console.log(`Created partner profile: ${profile.id}`)
  } else {
    profile = await db.workerProfile.update({
      where: { id: profile.id },
      data: {
        shopId: coxsShopId,
        kind: "PARTNER",
        approved: true,
        autoAssign: true,
        officeList: true,
        businessName: "ST Nijhum Dwip Cruise",
      },
    })
    console.log(`Verified partner profile: ${profile.id}`)
  }

  // Ensure skill links to saint-martin-ship.
  await db.workerSkill.upsert({
    where: { workerId_categoryId: { workerId: profile.id, categoryId: coxsCategoryId } },
    update: {},
    create: { workerId: profile.id, categoryId: coxsCategoryId },
  })

  // Ensure APPROVED TicketStock exists for ALL 13 active ST Nijhum Dwip offerings (including Standing Round Trip).
  for (const off of coxsOfferingIds) {
    const existing = await db.ticketStock.findFirst({
      where: { workerId: profile.id, offeringId: off.id },
    })
    if (existing) {
      if (existing.status !== "APPROVED" || existing.qty < 3000) {
        await db.ticketStock.update({
          where: { id: existing.id },
          data: { status: "APPROVED", qty: Math.max(3000, existing.qty) },
        })
      }
    } else {
      await db.ticketStock.create({
        data: {
          shopId: coxsShopId,
          workerId: profile.id,
          offeringId: off.id,
          qty: 3000,
          sold: 0,
          status: "APPROVED",
          note: "ST Nijhum Dwip Cruise Official Partner Stock (Tourist Season 2026-2027)",
        },
      })
    }
  }
  console.log(`Verified APPROVED TicketStock for all ${coxsOfferingIds.length} ST Nijhum Dwip offerings.`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
