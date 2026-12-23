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

export const SHIP_ID_TYPES: Array<{ id: ShipIdType; bn: string; en: string; placeholderBn: string; placeholderEn: string }> = [
  { id: "NID", bn: "জাতীয় পরিচয়পত্র (NID)", en: "National ID (NID)", placeholderBn: "১০, ১৩ বা ১৭ সংখ্যার NID নম্বর", placeholderEn: "10, 13 or 17 digit NID number" },
  { id: "PASSPORT", bn: "পাসপোর্ট", en: "Passport", placeholderBn: "পাসপোর্ট নম্বর (যেমন A01234567)", placeholderEn: "Passport number (e.g. A01234567)" },
  { id: "BIRTH", bn: "জন্ম নিবন্ধন", en: "Birth Certificate", placeholderBn: "১৭ সংখ্যার জন্ম নিবন্ধন নম্বর", placeholderEn: "17-digit Birth Certificate number" },
]

export const SHIP_ROUTES: Record<ShipRouteDir, { bn: string; en: string; shortBn: string; shortEn: string }> = {
  round: {
    bn: "কক্সবাজার (নুনিয়ারছড়া ঘাট) ⇄ সেন্ট মার্টিন (আসা-যাওয়া)",
    en: "Cox's Bazar (Nuniarchhara) ⇄ Saint Martin (Round Trip)",
    shortBn: "কক্সবাজার ⇄ সেন্ট মার্টিন",
    shortEn: "Cox's Bazar ⇄ Saint Martin",
  },
  coxToSm: {
    bn: "কক্সবাজার (নুনিয়ারছড়া ঘাট) → সেন্ট মার্টিন (একমুখী)",
    en: "Cox's Bazar (Nuniarchhara) → Saint Martin (One Way)",
    shortBn: "কক্সবাজার → সেন্ট মার্টিন",
    shortEn: "Cox's Bazar → Saint Martin",
  },
  smToCox: {
    bn: "সেন্ট মার্টিন জেটি ঘাট → কক্সবাজার (একমুখী)",
    en: "Saint Martin Jetty → Cox's Bazar (One Way)",
    shortBn: "সেন্ট মার্টিন → কক্সবাজার",
    shortEn: "Saint Martin → Cox's Bazar",
  },
}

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

export type ShipPassengerMeta = {
  tripType: ShipTripType
  routeDir: ShipRouteDir
  gender: ShipGender
  idType: ShipIdType
  idNumber: string
  companions?: string
  userNote?: string
}

export function formatShipBookingNotes(meta: ShipPassengerMeta): string {
  const lines = [
    `[SHIP_META]`,
    `Trip: ${meta.tripType === "round" ? "Round Trip" : "One Way"}`,
    `RouteDir: ${meta.routeDir}`,
    `Gender: ${meta.gender}`,
    `IDType: ${meta.idType}`,
    `IDNumber: ${meta.idNumber.trim()}`,
  ]
  if (meta.companions?.trim()) {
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
  idType: string
  idNumber: string
  companions: string
  userNote: string
}

export function parseShipBookingNotes(raw: string): ParsedShipNotes {
  const empty: ParsedShipNotes = {
    structured: false,
    tripType: null,
    routeDir: null,
    gender: "",
    idType: "",
    idNumber: "",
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
    idType: "",
    idNumber: "",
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
    } else if (trimmed.startsWith("IDType:")) {
      out.idType = trimmed.slice(7).trim()
    } else if (trimmed.startsWith("IDNumber:")) {
      out.idNumber = trimmed.slice(9).trim()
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
