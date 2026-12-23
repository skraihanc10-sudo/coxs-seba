import type { Locale } from "./format"

/**
 * Shared ST Nijhum Dwip Cruise ticketing metadata, constants & structured-note
 * serializer/parser (stored inside ServiceBooking.notes so SQLite schema stays
 * 100% backwards-compatible with zero risky migrations).
 */

export const SHIP_MAX_TICKETS_PER_ID = 5
export const SHIP_MAX_ROOMS_PER_BOOKING = 2

export type ShipTripType = "round" | "oneway"
export type ShipRouteDir = "round" | "coxToSm" | "smToCox"
export type ShipGender = "MALE" | "FEMALE" | "OTHER"
export type ShipIdType = "NID" | "PASSPORT" | "BIRTH"

export const SHIP_GENDERS: Array<{ id: ShipGender; bn: string; en: string }> = [
  { id: "MALE", bn: "পুরুষ", en: "Male" },
  { id: "FEMALE", bn: "নারী", en: "Female" },
  { id: "OTHER", bn: "অন্যান্য", en: "Other" },
]

export const SHIP_ID_TYPES: Array<{
  id: ShipIdType
  bn: string
  en: string
  hintBn: string
  hintEn: string
  placeholderBn: string
  placeholderEn: string
}> = [
  {
    id: "NID",
    bn: "জাতীয় পরিচয়পত্র (NID)",
    en: "National ID (NID)",
    hintBn: "NID কার্ডের ১০, ১৩ বা ১৭ সংখ্যার নম্বর। শুধু টিকিট ইস্যুর কাজে ব্যবহৃত হবে, অন্য কোথাও দেখানো হবে না।",
    hintEn: "The 10, 13 or 17 digit number on the NID card. Only used to issue the ticket, never shown anywhere else.",
    placeholderBn: "১০, ১৩ বা ১৭ সংখ্যার NID নম্বর",
    placeholderEn: "10, 13 or 17 digit NID number",
  },
  {
    id: "PASSPORT",
    bn: "পাসপোর্ট",
    en: "Passport",
    hintBn: "পাসপোর্টে যেভাবে লেখা আছে (যেমন A01234567)। শুধু টিকিট ইস্যুর কাজে ব্যবহৃত হবে।",
    hintEn: "As printed in the passport, e.g. A01234567. Only used to issue the ticket, never shown anywhere else.",
    placeholderBn: "যেমন: A01234567",
    placeholderEn: "e.g. A01234567",
  },
  {
    id: "BIRTH",
    bn: "জন্ম নিবন্ধন",
    en: "Birth certificate",
    hintBn: "১৭ সংখ্যার জন্ম নিবন্ধন নম্বর। শুধু টিকিট ইস্যুর কাজে ব্যবহৃত হবে।",
    hintEn: "The 17 digit birth registration number. Only used to issue the ticket, never shown anywhere else.",
    placeholderBn: "১৭ সংখ্যার জন্ম নিবন্ধন নম্বর",
    placeholderEn: "17 digit birth registration number",
  },
]

export const SHIP_ROUTES: Record<ShipRouteDir, { bn: string; en: string; shortBn: string; shortEn: string }> = {
  round: {
    bn: "কক্সবাজার (নুনিয়ারছড়া বিআইডব্লিউটিএ ঘাট) ⇄ সেন্ট মার্টিন",
    en: "Cox's Bazar (Nuniachora BIWTA Ghat) ⇄ Saint Martin",
    shortBn: "কক্সবাজার ⇄ সেন্ট মার্টিন",
    shortEn: "Cox's Bazar ⇄ Saint Martin",
  },
  coxToSm: {
    bn: "কক্সবাজার (নুনিয়ারছড়া বিআইডব্লিউটিএ ঘাট) → সেন্ট মার্টিন",
    en: "Cox's Bazar (Nuniachora BIWTA Ghat) → Saint Martin",
    shortBn: "কক্সবাজার → সেন্ট মার্টিন",
    shortEn: "Cox's Bazar → Saint Martin",
  },
  smToCox: {
    bn: "সেন্ট মার্টিন জেটি ঘাট → কক্সবাজার",
    en: "Saint Martin Jetty Ghat → Cox's Bazar",
    shortBn: "সেন্ট মার্টিন → কক্সবাজার",
    shortEn: "Saint Martin → Cox's Bazar",
  },
}

/** All 13 official ST. Nijhum Dwip Cruise Terms & Conditions (verbatim from stnijhumdwipship.com). */
export const SHIP_TERMS: Array<{ bn: string; en: string }> = [
  { bn: "জাহাজ ছাড়ার কমপক্ষে ১ ঘণ্টা আগে জেটি ঘাটে উপস্থিত থাকতে হবে।", en: "Please report at the jetty at least 1 hour before departure." },
  { bn: "প্রিন্টেড টিকিট, ট্রাভেল পাস এবং একটি ফটো আইডি (NID/পাসপোর্ট) সাথে আনুন। বোর্ডিংয়ের সময় তিনটিই যাচাই করা হবে।", en: "Carry this printed ticket, your travel pass and a photo ID. All three are checked at boarding." },
  { bn: "জোয়ার-ভাটা, আবহাওয়া বা কর্তৃপক্ষের নির্দেশনায় ছাড়ার সময় পরিবর্তন হতে পারে। এমন পরিবর্তনের জন্য কোম্পানি দায়ী থাকবে না।", en: "Departure times may change because of tide, weather or instructions from the authorities. The company is not responsible for such changes." },
  { bn: "কোম্পানি কোনো যাত্রা বাতিল করলে শতভাগ রিফান্ড প্রদান করা হবে।", en: "Full refund if the company cancels a trip." },
  { bn: "যাত্রার ২৪ ঘণ্টা আগে পর্যন্ত যাত্রী ২০% চার্জ কেটে টিকিট বাতিল করতে পারবেন। এর পর কোনো রিফান্ড দেওয়া হবে না।", en: "Cancellation by the passenger is allowed up to 24 hours before departure with a 20% charge. No refund after that." },
  { bn: "দেরিতে ঘাটে এসে জাহাজ মিস করলে কোনো রিফান্ড দেওয়া হবে না।", en: "No refund if a passenger arrives late and misses the ship." },
  { bn: "হারিয়ে যাওয়া বা চুরি হওয়া টিকিট পুনরায় ইস্যু করা হবে না।", en: "Lost or stolen tickets will not be replaced." },
  { bn: "৫ বছর বা তার বেশি বয়সী শিশুদের জন্য পূর্ণ টিকিট প্রয়োজন।", en: "Children aged 5 or above need a full ticket." },
  { bn: "যাত্রীদের নিজস্ব মালামালের দায়িত্ব নিজেদেরই রাখতে হবে।", en: "Passengers are responsible for their own belongings." },
  { bn: "জাহাজে কোনো অস্ত্র, অবৈধ দ্রব্য বা দাহ্য পদার্থ বহন সম্পূর্ণ নিষিদ্ধ।", en: "Weapons, illegal goods and flammable items are not allowed on board." },
  { bn: "জাহাজের ভেতরে ধূমপান সম্পূর্ণ নিষিদ্ধ।", en: "Smoking is strictly prohibited on board." },
  { bn: "সাগরে কোনো প্লাস্টিক বা বর্জ্য ফেলবেন না।", en: "Do not throw plastic or waste into the sea." },
  { bn: "প্রয়োজনে কর্তৃপক্ষ সিট নম্বর পরিবর্তন করতে পারে।", en: "The authority may change seat numbers if necessary." },
]

/** Standing ticket is strictly Round Trip ONLY (never One Way). */
export function isStandingShipSlug(slug: string): boolean {
  return slug.toLowerCase().includes("standing")
}

export function isRoundShipSlug(slug: string): boolean {
  const s = slug.toLowerCase()
  return s.includes("round") || s.includes("standing")
}

export function isOneWayShipSlug(slug: string): boolean {
  const s = slug.toLowerCase()
  return s.includes("oneway") && !s.includes("standing")
}

export function shipGenderLabel(g: string, locale: Locale): string {
  const row = SHIP_GENDERS.find((x) => x.id === g)
  return row ? (locale === "bn" ? row.bn : row.en) : g
}

export function shipIdTypeLabel(t: string, locale: Locale): string {
  const row = SHIP_ID_TYPES.find((x) => x.id === t)
  return row ? (locale === "bn" ? row.bn : row.en) : t
}

export function shipRouteLabel(dir: string, locale: Locale, short = false): string {
  const row = SHIP_ROUTES[dir as ShipRouteDir] ?? SHIP_ROUTES.round
  if (short) return locale === "bn" ? row.shortBn : row.shortEn
  return locale === "bn" ? row.bn : row.en
}

export type OtherPassenger = {
  name: string
  gender: ShipGender
}

export type ShipPassengerMeta = {
  tripType: ShipTripType
  routeDir: ShipRouteDir
  gender: ShipGender
  dob?: string
  idType: ShipIdType
  idNumber: string
  nationality?: string
  address?: string
  otherPassengers?: OtherPassenger[]
  companions?: string
  userNote?: string
}

export function formatShipBookingNotes(meta: ShipPassengerMeta): string {
  const lines = [
    `[SHIP_META]`,
    `Trip: ${meta.tripType === "round" ? "Round Trip" : "One Way"}`,
    `RouteDir: ${meta.routeDir}`,
    `Gender: ${meta.gender}`,
    ...(meta.dob?.trim() ? [`DOB: ${meta.dob.trim()}`] : []),
    `IDType: ${meta.idType}`,
    `IDNumber: ${meta.idNumber.trim()}`,
    ...(meta.nationality?.trim() ? [`Nationality: ${meta.nationality.trim()}`] : []),
    ...(meta.address?.trim() ? [`Address: ${meta.address.trim().replace(/\s*\r?\n\s*/g, ", ")}`] : []),
  ]
  if (meta.otherPassengers?.length) {
    const formatted = meta.otherPassengers
      .map((p, i) => `${i + 2}. ${p.name.trim()} (${p.gender})`)
      .join(" | ")
    lines.push(`Companions: ${formatted}`)
  } else if (meta.companions?.trim()) {
    lines.push(`Companions: ${meta.companions.trim().replace(/\s*\r?\n\s*/g, " | ")}`)
  }
  if (meta.userNote?.trim()) {
    lines.push(`Note: ${meta.userNote.trim()}`)
  }
  return lines.join("\n")
}

export type ParsedShipNotes = {
  structured: boolean
  tripType: ShipTripType | null
  routeDir: ShipRouteDir | null
  gender: string
  dob: string
  idType: string
  idNumber: string
  nationality: string
  address: string
  companions: string
  userNote: string
}

export function parseShipBookingNotes(raw: string): ParsedShipNotes {
  const empty: ParsedShipNotes = {
    structured: false,
    tripType: null,
    routeDir: null,
    gender: "",
    dob: "",
    idType: "",
    idNumber: "",
    nationality: "",
    address: "",
    companions: "",
    userNote: raw.trim(),
  }
  if (!raw || !raw.includes("[SHIP_META]")) return empty
  const lines = raw.split(/\r?\n/)
  const out: ParsedShipNotes = {
    structured: true,
    tripType: null,
    routeDir: null,
    gender: "",
    dob: "",
    idType: "",
    idNumber: "",
    nationality: "",
    address: "",
    companions: "",
    userNote: "",
  }
  const extra: string[] = []
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed === "[SHIP_META]") continue
    if (trimmed.startsWith("Trip:")) {
      const v = trimmed.slice(5).trim().toLowerCase()
      out.tripType = v.includes("one") ? "oneway" : "round"
    } else if (trimmed.startsWith("RouteDir:")) {
      const v = trimmed.slice(9).trim()
      if (v === "round" || v === "coxToSm" || v === "smToCox") out.routeDir = v
    } else if (trimmed.startsWith("Gender:")) {
      out.gender = trimmed.slice(7).trim()
    } else if (trimmed.startsWith("DOB:")) {
      out.dob = trimmed.slice(4).trim()
    } else if (trimmed.startsWith("IDType:")) {
      out.idType = trimmed.slice(7).trim()
    } else if (trimmed.startsWith("IDNumber:")) {
      out.idNumber = trimmed.slice(9).trim()
    } else if (trimmed.startsWith("Nationality:")) {
      out.nationality = trimmed.slice(12).trim()
    } else if (trimmed.startsWith("Address:")) {
      out.address = trimmed.slice(8).trim()
    } else if (trimmed.startsWith("Companions:")) {
      out.companions = trimmed.slice(11).trim()
    } else if (trimmed.startsWith("Note:")) {
      extra.push(trimmed.slice(5).trim())
    } else {
      extra.push(trimmed)
    }
  }
  out.userNote = extra.filter(Boolean).join("\n")
  return out
}
