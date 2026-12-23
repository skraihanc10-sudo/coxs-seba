import { z } from "zod"
import { AppError } from "./errors"

/**
 * zod schemas for every form. Messages are "Bangla|English"; `parse` splits
 * them into an AppError so the user sees the message in their language.
 */
const msg = (bn: string, en: string) => ({ message: `${bn}|${en}` })

export function parse<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  const first = result.error.issues[0]
  const [bn, en] = (first?.message ?? "").split("|")
  if (bn && en) throw new AppError(bn, en)
  throw new AppError("ফর্মের তথ্যগুলো আবার দেখুন।", "Please check the form.")
}

/** FormData → plain object (repeated keys become arrays). */
export function formObject(form: FormData) {
  const out: Record<string, FormDataEntryValue | FormDataEntryValue[]> = {}
  for (const [key, value] of form.entries()) {
    const prev = out[key]
    if (prev === undefined) out[key] = value
    else out[key] = Array.isArray(prev) ? [...prev, value] : [prev, value]
  }
  return out
}

const text = (max: number) => z.string().trim().max(max, msg(`সর্বোচ্চ ${max} অক্ষর লিখুন।`, `Keep it under ${max} characters.`))
const optionalText = (max: number) => z.preprocess((v) => (v == null ? "" : v), text(max))
const id = z.string().trim().min(1, msg("একটা অপশন বেছে নিন।", "Choose an option.")).max(64)
const int = (min: number, max: number, bn: string, en: string) =>
  z.coerce.number().int(msg(bn, en)).min(min, msg(bn, en)).max(max, msg(bn, en))
const iso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, msg("একটা তারিখ বেছে নিন।", "Choose a date."))

export const phoneInput = z.string().trim().min(10, msg("মোবাইল নম্বর দিন।", "Enter your mobile number.")).max(20)

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, msg("ইমেইল বা মোবাইল নম্বর দিন।", "Enter your email or mobile number.")).max(120),
  password: z.string().min(1, msg("পাসওয়ার্ড দিন।", "Enter your password.")).max(200),
  next: optionalText(300),
})

export const otpSchema = z.object({
  phone: phoneInput,
  code: z.string().trim().regex(/^\d{6}$/, msg("৬ সংখ্যার কোডটা দিন।", "Enter the 6-digit code.")),
  name: optionalText(80),
  next: optionalText(300),
})

export const bookingSchema = z.object({
  offeringId: id,
  areaId: z.string().trim().max(60),
  addressLine: z.string().trim().min(4, msg("পুরো ঠিকানা লিখুন (বাড়ি, রোড)।", "Add your full address (house, road).")).max(200),
  landmark: optionalText(120),
  phone: phoneInput,
  contactName: optionalText(80),
  visitDate: iso,
  returnDate: optionalText(10),
  visitSlot: z.string().trim().min(1, msg("একটা সময় বেছে নিন।", "Choose a time slot.")).max(40),
  notes: optionalText(1000),
  quantity: z.coerce.number().min(0.5, msg("পরিমাণ দিন।", "Enter the quantity.")).max(500, msg("পরিমাণ ৫০০-এর কম দিন।", "Quantity must be under 500.")).default(1),
  teamSize: int(1, 20, "টিমে ১ থেকে ২০ জন দিন।", "Team size must be 1–20.").default(1),
  days: int(1, 30, "১ থেকে ৩০ দিন দিন।", "Days must be 1–30.").default(1),
  paymentMethod: z.enum(["CASH", "BKASH", "NAGAD"], msg("পেমেন্টের ধরন বেছে নিন।", "Choose how you'll pay.")),
  otp: optionalText(6),
  name: optionalText(80),
  /** Rentals: the vehicle picked and whether it is billed by the hour or by the day. */
  vehicleId: optionalText(40),
  rentalUnit: z.enum(["HOUR", "HALF", "DAY", "ROUTE"]).default("HOUR"),
  routeId: optionalText(40),
  couponCode: optionalText(20),
})

/** Direct ST Nijhum Dwip Cruise online booking request (matches stnijhumdwipship.com 3/4-step flow). */
export const shipTicketBookingSchema = z.object({
  offeringId: id,
  tripType: z.enum(["round", "oneway"], msg("ট্রিপের ধরন বেছে নিন (আসা-যাওয়া বা একমুখী)।", "Choose trip type (Round trip or One way).")),
  routeDir: z.enum(["round", "coxToSm", "smToCox"]).default("round"),
  visitDate: iso,
  returnDate: optionalText(10),
  quantity: int(1, 5, "একটি আইডি দিয়ে সর্বোচ্চ ৫টি টিকিট বুক করা যায়।", "One ID can hold at most 5 tickets for the same day.").default(1),
  contactName: z.string().trim().min(2, msg("যাত্রীর পুরো নাম লিখুন (NID / পাসপোর্ট অনুযায়ী)।", "Enter passenger full name as on NID or passport.")).max(80),
  gender: z.enum(["MALE", "FEMALE", "OTHER"], msg("যাত্রীর লিঙ্গ বেছে নিন।", "Select passenger gender.")),
  dob: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, msg("যাত্রীর জন্ম তারিখ দিন।", "Select date of birth.")),
  phone: phoneInput,
  email: z.string().trim().email(msg("কনফার্মেশনের জন্য সঠিক ইমেইল দিন।", "Enter a valid e-mail address for booking confirmation.")),
  idType: z.enum(["NID", "PASSPORT", "BIRTH"], msg("পরিচয়পত্রের ধরন বেছে নিন।", "Select ID document type.")),
  idNumber: z.string().trim().min(5, msg("সঠিক NID / পাসপোর্ট / জন্ম নিবন্ধন নম্বর দিন।", "Enter a valid NID, Passport or Birth Certificate number.")).max(40),
  nationality: optionalText(60),
  address: optionalText(300),
  otherPassengers: optionalText(2500),
  notes: optionalText(500),
  acceptTerms: z.preprocess((v) => v === "on" || v === "1" || v === "true" || v === true, z.literal(true, msg("শর্তাবলি মেনে টিক চিহ্ন দিন।", "Please accept the terms and conditions."))),
  paymentMethod: z.enum(["CASH", "BKASH", "NAGAD"]).default("CASH"),
  couponCode: optionalText(20),
})

export const couponSchema = z.object({
  id: optionalText(40),
  code: z.string().trim().min(3, msg("কোড দিন (৩–২০ অক্ষর)।", "Enter a code (3–20 characters).")).max(20),
  kind: z.enum(["PERCENT", "FIXED"], msg("ছাড়ের ধরন বেছে নিন।", "Choose the discount type.")),
  value: int(1, 500000, "ছাড়ের মান ১-এর বেশি দিন।", "Discount value must be at least 1."),
  minAmount: int(0, 10000000, "ন্যূনতম বিল ০ বা তার বেশি।", "Minimum amount must be 0 or more.").default(0),
  maxDiscount: int(0, 10000000, "সর্বোচ্চ ছাড় ০ বা তার বেশি।", "Max discount must be 0 or more.").default(0),
  categoryId: optionalText(40),
  startsAt: optionalText(10),
  endsAt: optionalText(10),
  usageLimit: int(0, 1000000, "মোট ব্যবহার ০ (সীমাহীন) বা তার বেশি।", "Usage limit must be 0 (unlimited) or more.").default(0),
  perCustomer: int(0, 1000, "প্রতি কাস্টমার ০ (সীমাহীন) বা তার বেশি।", "Per-customer limit must be 0 (unlimited) or more.").default(1),
  note: optionalText(200),
  active: z.preprocess((v) => v === "on" || v === "1" || v === true, z.boolean()),
})

const vehicleFields = {
  offeringId: id,
  title: z.string().trim().min(2, msg("গাড়ির নাম দিন (যেমন Toyota Noah 2018)।", "Name the vehicle (e.g. Toyota Noah 2018).")).max(80),
  titleBn: optionalText(80),
  plate: optionalText(30),
  seats: int(1, 60, "সিট সংখ্যা ১–৬০।", "Seats must be 1–60.").default(2),
  detail: optionalText(500),
  detailBn: optionalText(500),
  pricePerHour: int(0, 100000, "ঘণ্টার ভাড়া ০–১,০০,০০০।", "Hourly rate must be 0–100,000.").default(0),
  pricePerDay: int(0, 500000, "দিনের ভাড়া ০–৫,০০,০০০।", "Daily rate must be 0–500,000.").default(0),
  pricePerHalfDay: int(0, 500000, "হাফ-ডে ভাড়া ০–৫,০০,০০০।", "Half-day rate must be 0–500,000.").default(0),
  specs: optionalText(200),
  routes: optionalText(4000),
  minHours: int(1, 24, "সর্বনিম্ন ঘণ্টা ১–২৪।", "Minimum hours must be 1–24.").default(2),
}

const time = z.string().trim().regex(/^\d{2}:\d{2}$/, msg("সময় HH:MM ফরম্যাটে দিন।", "Time must be HH:MM.")).default("14:00")

const propertyFields = {
  kind: z.enum(["RESORT", "HOTEL", "COTTAGE", "GUESTHOUSE"], msg("ধরন বেছে নিন।", "Pick a kind.")),
  areaId: id,
  name: z.string().trim().min(2, msg("রিসোর্ট/হোটেলের নাম দিন।", "Name the property.")).max(100),
  nameBn: optionalText(100),
  address: optionalText(200),
  addressBn: optionalText(200),
  amenities: optionalText(300),
  checkIn: time,
  checkOut: time,
  policy: optionalText(600),
  policyBn: optionalText(600),
  detail: optionalText(1000),
  detailBn: optionalText(1000),
  rooms: z.string().trim().min(3, msg("অন্তত একটা রুমের ধরন দিন।", "Add at least one room type.")).max(4000),
}

/** A partner editing/adding a property, or an admin editing any property of the shop. */
export const propertySchema = z.object({
  id: optionalText(40),
  workerId: optionalText(40),
  sort: int(0, 999, "ক্রম ০–৯৯৯।", "Sort must be 0–999.").default(0),
  ...propertyFields,
})

/** A customer booking rooms for a date range. */
export const stayBookingSchema = z.object({
  propertyId: id,
  roomTypeId: id,
  checkIn: iso,
  checkOut: iso,
  rooms: int(1, 10, "১ থেকে ১০টা রুম।", "Rooms must be 1–10.").default(1),
  guests: int(1, 60, "১ থেকে ৬০ জন।", "Guests must be 1–60.").default(2),
  phone: phoneInput,
  contactName: optionalText(80),
  notes: optionalText(1000),
  paymentMethod: z.enum(["CASH", "BKASH", "NAGAD"], msg("পেমেন্টের ধরন বেছে নিন।", "Choose how you'll pay.")),
  otp: optionalText(6),
  name: optionalText(80),
  couponCode: optionalText(20),
})

const storeFields = {
  name: z.string().trim().min(2, msg("দোকানের নাম দিন।", "Name the store.")).max(80),
  nameBn: optionalText(80),
  address: optionalText(200),
  addressBn: optionalText(200),
  detail: optionalText(600),
  detailBn: optionalText(600),
}

export const storeSchema = z.object({
  id: optionalText(40),
  workerId: optionalText(40),
  sort: int(0, 999, "ক্রম ০–৯৯৯।", "Sort must be 0–999.").default(0),
  ...storeFields,
})

export const productSchema = z.object({
  id: optionalText(40),
  groupId: id,
  storeId: optionalText(40),
  name: z.string().trim().min(2, msg("প্রোডাক্টের নাম দিন।", "Name the product.")).max(100),
  nameBn: optionalText(100),
  slug: optionalText(80),
  badge: optionalText(30),
  detail: optionalText(1000),
  detailBn: optionalText(1000),
  variants: z.string().trim().min(3, msg("অন্তত একটা ভ্যারিয়েন্ট দিন।", "Add at least one variant.")).max(2000),
  sort: int(0, 999, "ক্রম ০–৯৯৯।", "Sort must be 0–999.").default(0),
  active: z.preprocess((v) => v === "on" || v === "1" || v === true, z.boolean()),
})

export const productGroupSchema = z.object({
  id: optionalText(40),
  name: z.string().trim().min(2, msg("গ্রুপের নাম দিন।", "Name the group.")).max(60),
  nameBn: optionalText(60),
  sort: int(0, 999, "ক্রম ০–৯৯৯।", "Sort must be 0–999.").default(0),
})

/** A customer checking out their cart. */
export const shopOrderSchema = z.object({
  cart: z.string().min(2, msg("কার্ট খালি।", "Your cart is empty.")).max(8000),
  phone: phoneInput,
  contactName: z.string().trim().min(2, msg("নাম দিন।", "Add your name.")).max(80),
  addressLine: z.string().trim().min(6, msg("পুরো ডেলিভারি ঠিকানা লিখুন।", "Enter the full delivery address.")).max(300),
  landmark: optionalText(120),
  notes: optionalText(500),
  paymentMethod: z.enum(["CASH", "BKASH", "NAGAD"], msg("পেমেন্টের ধরন বেছে নিন।", "Choose how you'll pay.")),
  otp: optionalText(6),
  name: optionalText(80),
  couponCode: optionalText(20),
})

/** A partner (vehicle owner) signing up with their first vehicle. */
/** A partner editing/adding one of their vehicles, or an admin editing any vehicle of the shop. */
export const vehicleSchema = z.object({
  id: optionalText(40),
  workerId: optionalText(40),
  sort: int(0, 999, "ক্রম ০–৯৯৯।", "Sort must be 0–999.").default(0),
  ...vehicleFields,
})

export const quoteSchema = z.object({
  code: z.string().trim().min(3).max(20),
  amount: int(50, 500000, "৫০ থেকে ৫,০০,০০০ টাকার মধ্যে দাম দিন।", "Enter a quote between ৳50 and ৳500,000."),
  note: optionalText(300),
})

export const rescheduleSchema = z.object({
  code: z.string().trim().min(3).max(20),
  visitDate: iso,
  returnDate: optionalText(10),
  visitSlot: z.string().trim().min(1, msg("একটা সময় বেছে নিন।", "Choose a time slot.")).max(40),
})

export const reviewSchema = z.object({
  code: z.string().trim().min(3).max(20),
  rating: int(1, 5, "১ থেকে ৫ তারা বেছে নিন।", "Choose 1 to 5 stars."),
  comment: z.string().trim().min(3, msg("ছোট করে লিখুন কেমন লাগল।", "Write a few words about the job.")).max(1000),
})

export const messageSchema = z.object({
  body: z.string().trim().min(1, msg("কিছু একটা লিখুন।", "Write a message.")).max(2000, msg("বার্তা ছোট করুন।", "Shorten the message.")),
})

export const ticketSchema = z.object({
  subject: z.string().trim().min(4, msg("বিষয়টা লিখুন।", "Add a subject.")).max(120),
  category: z.enum(["COMPLAINT", "REFUND", "WORKER", "OTHER"]).catch("OTHER"),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).catch("NORMAL"),
  body: z.string().trim().min(5, msg("সমস্যাটা একটু লিখুন।", "Describe the problem.")).max(2000),
  bookingCode: optionalText(20),
})

export const categorySchema = z.object({
  id: optionalText(40),
  slug: z.string().trim().regex(/^[a-z0-9-]{2,40}$/, msg("স্লাগ ছোট হাতের ইংরেজি, সংখ্যা বা - দিয়ে লিখুন।", "Slug: lowercase letters, numbers and dashes.")),
  name: z.string().trim().min(2, msg("ইংরেজি নাম দিন।", "Add the English name.")).max(60),
  nameBn: z.string().trim().min(2, msg("বাংলা নাম দিন।", "Add the Bangla name.")).max(60),
  blurb: optionalText(200),
  blurbBn: optionalText(200),
  icon: optionalText(30),
  image: optionalText(200),
  flow: z.enum(["STANDARD", "LAUNDRY", "TEAM", "CUSTOM", "RENTAL", "STAY", "SHOP"]).catch("STANDARD"),
  codePrefix: z.preprocess((v) => String(v ?? "").trim().toUpperCase(), z.string().regex(/^([A-Z]{2,3})?$/, msg("বুকিং নম্বরের প্রিফিক্স ২–৩টা ইংরেজি বড় হাতের অক্ষর (যেমন CL)।", "Booking prefix: 2–3 capital letters (e.g. CL)."))),
  sort: int(0, 999, "ক্রম ০–৯৯৯ দিন।", "Order must be 0–999.").default(0),
})

export const offeringSchema = z.object({
  id: optionalText(40),
  categoryId: id,
  slug: z.string().trim().regex(/^[a-z0-9-]{2,40}$/, msg("স্লাগ ছোট হাতের ইংরেজি, সংখ্যা বা - দিয়ে লিখুন।", "Slug: lowercase letters, numbers and dashes.")),
  name: z.string().trim().min(2, msg("ইংরেজি নাম দিন।", "Add the English name.")).max(80),
  nameBn: z.string().trim().min(2, msg("বাংলা নাম দিন।", "Add the Bangla name.")).max(80),
  detail: optionalText(300),
  detailBn: optionalText(300),
  pricing: z.enum(["FIXED", "PER_KG", "PER_ITEM", "PER_HOUR", "PER_DAY", "PER_ROOM", "QUOTE"], msg("দামের ধরন বেছে নিন।", "Choose a pricing type.")),
  price: int(0, 500000, "সঠিক দাম দিন।", "Enter a valid price."),
  minQty: int(1, 100, "সর্বনিম্ন পরিমাণ ১–১০০ দিন।", "Minimum must be 1–100.").default(1),
  durationMin: int(10, 10080, "সময় ১০ মিনিট থেকে ৭ দিনের মধ্যে দিন।", "Duration must be 10 min to 7 days.").default(60),
  sort: int(0, 999, "ক্রম ০–৯৯৯ দিন।", "Order must be 0–999.").default(0),
})

export const areaSchema = z.object({
  id: optionalText(40),
  slug: z.string().trim().regex(/^[a-z0-9-]{2,40}$/, msg("স্লাগ ছোট হাতের ইংরেজি দিয়ে লিখুন।", "Slug: lowercase letters, numbers and dashes.")),
  name: z.string().trim().min(2, msg("ইংরেজি নাম দিন।", "Add the English name.")).max(60),
  nameBn: z.string().trim().min(2, msg("বাংলা নাম দিন।", "Add the Bangla name.")).max(60),
  charge: int(0, 5000, "চার্জ ০–৫০০০ টাকা দিন।", "Charge must be ৳0–5000."),
  sort: int(0, 999, "ক্রম ০–৯৯৯ দিন।", "Order must be 0–999.").default(0),
})

export const workerSchema = z.object({
  id: optionalText(40),
  name: z.string().trim().min(2, msg("নাম দিন।", "Add the name.")).max(80),
  phone: phoneInput,
  email: z.union([z.literal(""), z.string().trim().email(msg("সঠিক ইমেইল দিন।", "Enter a valid email."))]).default(""),
  password: optionalText(100),
  nid: z.string().trim().regex(/^(\d{10}|\d{13}|\d{17})?$/, msg("NID ১০, ১৩ বা ১৭ সংখ্যার হয়।", "NID must be 10, 13 or 17 digits.")).default(""),
  isRider: z.preprocess((v) => v === "on" || v === "1" || v === true, z.boolean()),
  autoAssign: z.preprocess((v) => v === "on" || v === "1" || v === true, z.boolean()),
  skills: z.array(z.string()).min(1, msg("অন্তত একটা দক্ষতা বেছে নিন।", "Pick at least one skill.")),
  areas: z.array(z.string()).default([]),
})

export const staffSchema = z.object({
  name: z.string().trim().min(2, msg("নাম দিন।", "Add the name.")).max(80),
  email: z.string().trim().email(msg("সঠিক ইমেইল দিন।", "Enter a valid email.")),
  phone: z.preprocess((v) => (v == null ? "" : v), z.string().trim().max(20)),
  password: z.string().min(6, msg("পাসওয়ার্ড অন্তত ৬ অক্ষরের দিন।", "Password must be at least 6 characters.")).max(100),
  role: z.enum(["SUPPORT", "ADMIN"]).catch("SUPPORT"),
  /** Owners may create staff for any shop; shop admins always get their own shop. */
  shopId: optionalText(40),
})

export const shopSchema = z.object({
  id: optionalText(40),
  slug: z.string().trim().regex(/^[a-z0-9-]{2,40}$/, msg("স্লাগ ছোট হাতের ইংরেজি, সংখ্যা বা - দিয়ে লিখুন।", "Slug: lowercase letters, numbers and dashes.")),
  name: z.string().trim().min(2, msg("ইংরেজি নাম দিন।", "Add the English name.")).max(80),
  nameBn: z.string().trim().min(2, msg("বাংলা নাম দিন।", "Add the Bangla name.")).max(80),
  city: z.string().trim().min(2, msg("শহর/এলাকার ইংরেজি নাম দিন।", "Add the city in English.")).max(80),
  cityBn: z.string().trim().min(2, msg("শহর/এলাকার বাংলা নাম দিন।", "Add the city in Bangla.")).max(80),
  kind: z.enum(["BRANCH", "PARTNER"]).catch("BRANCH"),
  phone: optionalText(30),
  whatsapp: optionalText(30),
  email: z.union([z.literal(""), z.string().trim().email(msg("সঠিক ইমেইল দিন।", "Enter a valid email."))]).default(""),
  address: optionalText(200),
  addressBn: optionalText(200),
  blurb: optionalText(300),
  blurbBn: optionalText(300),
  sort: int(0, 999, "ক্রম ০–৯৯৯ দিন।", "Order must be 0–999.").default(0),
  /** On create: copy services, prices and reply templates from this shop. */
  copyFrom: optionalText(40),
  /** On create: one line per area, "slug | English | বাংলা | charge". */
  areasText: optionalText(5000),
  adminName: optionalText(80),
  adminEmail: z.union([z.literal(""), z.string().trim().email(msg("অ্যাডমিনের সঠিক ইমেইল দিন।", "Enter a valid admin email."))]).default(""),
  adminPassword: optionalText(100),
})

export const profileSchema = z.object({
  name: z.string().trim().min(2, msg("নাম দিন।", "Add your name.")).max(80),
  email: z.union([z.literal(""), z.string().trim().email(msg("সঠিক ইমেইল দিন।", "Enter a valid email."))]).default(""),
  password: optionalText(100),
})

export const addressSchema = z.object({
  label: optionalText(30),
  areaId: z.string().trim().max(60),
  line: z.string().trim().min(4, msg("পুরো ঠিকানা লিখুন।", "Add the full address.")).max(200),
  landmark: optionalText(120),
  phone: phoneInput,
})

export const faqSchema = z.object({
  id: optionalText(40),
  question: z.string().trim().min(3).max(200),
  questionBn: z.string().trim().min(3, msg("বাংলা প্রশ্ন দিন।", "Add the Bangla question.")).max(200),
  answer: z.string().trim().min(3).max(1000),
  answerBn: z.string().trim().min(3, msg("বাংলা উত্তর দিন।", "Add the Bangla answer.")).max(1000),
  sort: int(0, 999, "ক্রম ০–৯৯৯ দিন।", "Order must be 0–999.").default(0),
})

export const templateSchema = z.object({
  id: optionalText(40),
  title: z.string().trim().min(2, msg("শিরোনাম দিন।", "Add a title.")).max(60),
  body: z.string().trim().min(3, msg("উত্তরটা লিখুন।", "Write the reply.")).max(1000),
  sort: int(0, 999, "ক্রম ০–৯৯৯ দিন।", "Order must be 0–999.").default(0),
})

/** Anyone becoming a partner: an account, identity papers and the category they will sell under. Listings come later from the panel. */
export const partnerSignupSchema = z.object({
  name: z.string().trim().min(2, msg("আপনার নাম দিন।", "Add your name.")).max(80),
  phone: phoneInput,
  email: z.union([z.literal(""), z.string().trim().email(msg("সঠিক ইমেইল দিন।", "Enter a valid email."))]).default(""),
  password: z.string().min(6, msg("পাসওয়ার্ড অন্তত ৬ অক্ষরের দিন।", "Password must be at least 6 characters.")).max(100),
  categoryId: z.string().trim().min(1, msg("কী ধরনের পার্টনার হতে চান বেছে নিন।", "Pick what you will offer.")).max(40),
  businessName: optionalText(100),
  idType: z.enum(["NID", "PASSPORT", "BIRTH", "DRIVING"], msg("পরিচয়পত্রের ধরন বেছে নিন।", "Pick the ID type.")),
  idNumber: z.string().trim().min(5, msg("পরিচয়পত্রের নম্বর দিন।", "Enter the ID number.")).max(40),
  agree: z.preprocess((v) => v === "on" || v === "1" || v === true, z.literal(true, msg("শর্তে সম্মতি দিন।", "Please accept the terms."))),
})
export type PartnerSignupInput = z.infer<typeof partnerSignupSchema>
