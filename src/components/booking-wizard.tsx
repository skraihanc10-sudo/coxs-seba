"use client"

import Link from "next/link"
import { useMemo, useState, useTransition } from "react"
import { Camera, Check, ChevronLeft, MapPin, ShieldCheck, Ticket } from "lucide-react"
import { checkCouponAction, createBookingAction } from "@/actions/booking"
import { sendOtpAction } from "@/actions/auth"
import { ActionForm, SubmitButton } from "./forms"
import { DocumentDrop } from "./document-drop"
import { addDaysIso, ShipRouteDateBox } from "./ship-route-date-box"
import { estimate, unitLabel, usesQuantity } from "@/lib/pricing"
import { formatDay, num, taka, type Locale } from "@/lib/format"
import { photoUrl } from "@/lib/vehicles"

type Area = { id: string; name: string; nameBn: string; charge: number }
type Address = { id: string; label: string; areaId: string; line: string; landmark: string; phone: string }

export type WizardProps = {
  locale: Locale
  /** The branch the customer is booking with; its city drives every "we only serve …" line. */
  shop: { slug: string; name: string; nameBn: string; city: string; cityBn: string }
  category: { id: string; slug: string; name: string; nameBn: string; flow: string }
  offering: { id: string; slug?: string; name: string; nameBn: string; pricing: string; price: number; minQty: number; detail: string; detailBn: string }
  areas: Area[]
  slots: string[]
  days: string[]
  initialDate?: string
  initialReturnDate?: string
  shipSlots?: Record<string, { limit: number; booked: number; left: number; classLeft: number }> | null
  shipCounter?: string
  payments: Array<{ id: string; label: string; labelBn: string; hint: string; hintBn: string }>
  user: { name: string; phone: string; addresses: Address[] } | null
  /** Rentals: the exact vehicle picked on the category page. Its rates replace the offering's. */
  vehicle?: { id: string; title: string; titleBn: string; seats: number; plate: string; photo: string; pricePerHour: number; pricePerDay: number
  pricePerHalfDay: number; minHours: number; owner: string } | null
  route?: { id: string; name: string; spots: string; hours: string; capacity: string; price: number } | null
}

export function BookingWizard({ locale, shop, category, offering, areas, slots, days, initialDate, initialReturnDate, shipSlots = null, shipCounter, payments, user, vehicle, route = null }: WizardProps) {
  const bn = locale === "bn"
  const T = (b: string, e: string) => (bn ? b : e)
  const name = (r: { name: string; nameBn: string }) => (bn ? r.nameBn : r.name)
  const team = category.flow === "TEAM"
  const custom = category.flow === "CUSTOM"
  const rental = category.flow === "RENTAL"
  const shipTicket = Boolean(shipSlots)
  const isRoundShip = shipTicket && Boolean(offering.slug?.includes("round"))
  const city = bn ? shop.cityBn : shop.city
  const quote = offering.pricing === "QUOTE"

  // A picked vehicle is billed by the hour or by the day at its own rates.
  const [rentalUnit, setRentalUnit] = useState<"HOUR" | "HALF" | "DAY" | "ROUTE">(route ? "ROUTE" : vehicle ? (vehicle.pricePerHour ? "HOUR" : vehicle.pricePerDay ? "DAY" : vehicle.pricePerHalfDay ? "HALF" : "ROUTE") : "HOUR")
  const pricing = vehicle ? (rentalUnit === "HALF" || rentalUnit === "ROUTE" ? "FIXED" : rentalUnit === "DAY" ? "PER_DAY" : "PER_HOUR") : offering.pricing
  const unitPrice = vehicle ? (rentalUnit === "ROUTE" ? (route?.price ?? 0) : rentalUnit === "HALF" ? vehicle.pricePerHalfDay : rentalUnit === "DAY" ? vehicle.pricePerDay : vehicle.pricePerHour) : offering.price
  const minQty = vehicle ? (rentalUnit === "HOUR" ? vehicle.minHours : 1) : offering.minQty
  const unitText = vehicle && rentalUnit === "ROUTE" ? (bn ? "রুট প্যাকেজ" : "route package") : vehicle && rentalUnit === "HALF" ? (bn ? "হাফ-ডে (৬ ঘণ্টা)" : "half-day (6 h)") : unitLabel(pricing, locale)
  const quantityJob = usesQuantity(pricing)

  const [step, setStep] = useState(1)
  const [quantity, setQuantity] = useState(minQty)
  const [teamSize, setTeamSize] = useState(team ? 3 : 1)
  const [dayCount, setDayCount] = useState(1)
  const [areaId, setAreaId] = useState(user?.addresses[0]?.areaId ?? (shipTicket ? (areas[0]?.id ?? "") : ""))
  const [addressLine, setAddressLine] = useState(shipTicket ? "HANDYO Ship Ticket Counter" : (user?.addresses[0]?.line ?? ""))
  const [landmark, setLandmark] = useState(shipTicket ? "" : (user?.addresses[0]?.landmark ?? ""))
  const [phone, setPhone] = useState(user?.phone ?? "")
  const [contactName, setContactName] = useState(user?.name ?? "")
  const [nidCount, setNidCount] = useState(0)
  const minDay = days[0] ?? ""
  const maxDay = days[days.length - 1] ?? minDay
  const defaultGoingDay = initialDate && days.includes(initialDate) ? initialDate : (shipSlots ? (days[1] ?? days.find((d) => (shipSlots[d]?.classLeft ?? 0) > 0) ?? minDay) : minDay)
  const defaultReturnDay = isRoundShip
    ? (initialReturnDate && days.includes(initialReturnDate) && initialReturnDate >= defaultGoingDay ? initialReturnDate : addDaysIso(defaultGoingDay, 1, maxDay))
    : ""
  const [visitDate, setVisitDate] = useState(defaultGoingDay)
  const [returnDate, setReturnDate] = useState(defaultReturnDay)
  const [visitSlot, setVisitSlot] = useState(shipTicket ? (slots[0] ?? "07:00 AM") : "")
  const goingShipSlot = shipSlots ? (shipSlots[visitDate] ?? null) : null
  const returnShipSlot = isRoundShip && shipSlots && returnDate ? (shipSlots[returnDate] ?? null) : null
  const activeShipSlot = goingShipSlot
    ? {
        limit: goingShipSlot.limit,
        booked: goingShipSlot.booked,
        left: isRoundShip && returnShipSlot && returnDate !== visitDate ? Math.min(goingShipSlot.left, returnShipSlot.left) : goingShipSlot.left,
        classLeft: isRoundShip && returnShipSlot && returnDate !== visitDate ? Math.min(goingShipSlot.classLeft, returnShipSlot.classLeft) : goingShipSlot.classLeft,
      }
    : null
  const maxQty = activeShipSlot ? Math.max(0, activeShipSlot.classLeft) : 200
  const [notes, setNotes] = useState("")
  const [payment, setPayment] = useState(payments[0]?.id ?? "CASH")
  const [otpNote, setOtpNote] = useState("")
  const [couponCode, setCouponCode] = useState("")
  const [coupon, setCoupon] = useState<{ code: string; discount: number; label: string } | null>(null)
  const [couponNote, setCouponNote] = useState("")
  const [checkingCoupon, startCheckingCoupon] = useTransition()
  const [otpSent, setOtpSent] = useState(false)
  const [sending, startSending] = useTransition()
  const [problem, setProblem] = useState("")

  const area = areas.find((a) => a.id === areaId)
  const price = useMemo(
    () => estimate({ pricing, unitPrice, quantity: Math.max(minQty, quantity), days: dayCount, areaCharge: shipTicket ? 0 : (area?.charge ?? 0) }),
    [pricing, unitPrice, minQty, quantity, dayCount, area, shipTicket],
  )

  const discount = coupon ? Math.min(coupon.discount, price.work) : 0
  const payable = Math.max(0, price.total - discount)

  function applyCoupon() {
    const fd = new FormData()
    fd.set("code", couponCode)
    fd.set("categoryId", category.id)
    fd.set("work", String(price.work))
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

  function switchUnit(unit: "HOUR" | "HALF" | "DAY" | "ROUTE") {
    setRentalUnit(unit)
    setQuantity(unit === "HOUR" ? (vehicle?.minHours ?? 1) : 1)
  }

  function next() {
    setProblem("")
    if (step === 1 && custom && notes.trim().length < 10) return setProblem(T("কী কাজ লাগবে, একটু বিস্তারিত লিখুন।", "Tell us a little more about the job."))
    if (step === 1 && activeShipSlot) {
      if (activeShipSlot.classLeft <= 0) return setProblem(T("এই তারিখে এই ক্লাসের সব সিট শেষ হয়ে গেছে। অন্য তারিখ বেছে নিন।", "All seats in this class are booked on this date. Pick another date."))
      if (quantity > activeShipSlot.classLeft) return setProblem(T(`এই তারিখে সর্বোচ্চ ${num(activeShipSlot.classLeft, locale)}টি বুক করা যাবে।`, `You can book up to ${activeShipSlot.classLeft} on this date.`))
    }
    if (step === 2) {
      if (activeShipSlot) {
        if (activeShipSlot.classLeft <= 0) return setProblem(T("এই তারিখে এই ক্লাসের সব সিট শেষ হয়ে গেছে। অন্য তারিখ বেছে নিন।", "All seats in this class are booked on this date. Pick another date."))
        if (quantity > activeShipSlot.classLeft) return setProblem(T(`এই তারিখে সর্বোচ্চ ${num(activeShipSlot.classLeft, locale)}টি বুক করা যাবে।`, `You can book up to ${activeShipSlot.classLeft} on this date.`))
      }
      if (!areaId) return setProblem(T(`এলাকা বেছে নিন। এই মুহূর্তে আমরা শুধু ${shop.cityBn} এলাকায় সেবা দিচ্ছি।`, `Choose your area. Right now we only serve ${shop.city}.`))
      if (shipTicket && contactName.trim().length < 2) return setProblem(T("যাত্রীর পুরো নাম লিখুন।", "Enter passenger full name."))
      if (!shipTicket && addressLine.trim().length < 4) return setProblem(rental ? T("পিকআপ পয়েন্টটা লিখুন (হোটেল বা বাসার নাম)।", "Add your pickup point (hotel or home).") : T("পুরো ঠিকানা লিখুন।", "Add your full address."))
      if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ""))) return setProblem(T("সঠিক মোবাইল নম্বর দিন (০১ দিয়ে শুরু, ১১ সংখ্যা)।", "Enter a valid mobile number (11 digits, starting with 01)."))
      if (shipTicket && landmark.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(landmark.trim())) return setProblem(T("সঠিক ইমেইল দিন অথবা খালি রাখুন।", "Enter a valid email address or leave it empty."))
      if (shipTicket && nidCount < 1) return setProblem(T("জাতীয় পরিচয়পত্র (NID) বা পাসপোর্টের ছবি অথবা PDF আপলোড করুন।", "Please upload your NID or Passport photo or PDF."))
      if (!visitSlot) return setProblem(T("একটা সময় বেছে নিন।", "Choose a time slot."))
    }
    setStep((s) => Math.min(3, s + 1))
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function sendCode() {
    const fd = new FormData()
    fd.set("phone", phone)
    startSending(async () => {
      const r = await sendOtpAction({}, fd)
      setOtpNote(r.error ?? r.message ?? "")
      if (r.ok) setOtpSent(true)
    })
  }

  const applyAddress = (a: Address) => {
    setAreaId(a.areaId)
    setAddressLine(a.line)
    setLandmark(a.landmark)
    setPhone(a.phone)
  }

  const stepTitles = shipTicket
    ? [T("টিকিট ও তারিখ", "Ticket & dates"), T("যাত্রীর তথ্য", "Passenger info"), T("নিশ্চিত করুন", "Confirm")]
    : [T("সেবা ও অপশন", "Service & options"), T("ঠিকানা ও সময়", "Address & time"), T("নিশ্চিত করুন", "Confirm")]

  return (
    <ActionForm action={createBookingAction} resetOnSuccess={false} className="pb-24 md:pb-6">
      <input type="hidden" name="offeringId" value={offering.id} />
      <input type="hidden" name="areaId" value={areaId} />
      <input type="hidden" name="visitDate" value={visitDate} />
      {isRoundShip ? <input type="hidden" name="returnDate" value={returnDate} /> : null}
      <input type="hidden" name="visitSlot" value={visitSlot} />
      <input type="hidden" name="paymentMethod" value={payment} />
      <input type="hidden" name="quantity" value={quantity} />
      <input type="hidden" name="teamSize" value={teamSize} />
      <input type="hidden" name="days" value={dayCount} />
      <input type="hidden" name="couponCode" value={coupon?.code ?? ""} />
      {vehicle ? <input type="hidden" name="vehicleId" value={vehicle.id} /> : null}
      {vehicle ? <input type="hidden" name="rentalUnit" value={rentalUnit} /> : null}
      {vehicle && route ? <input type="hidden" name="routeId" value={route.id} /> : null}

      {/* Stepper */}
      <ol className="mb-3.5 grid grid-cols-3 gap-1.5 md:mb-5 md:gap-2">
        {stepTitles.map((label, i) => {
          const n = i + 1
          return (
            <li key={label} className="flex items-center gap-1.5 text-[11px] font-bold sm:gap-2 sm:text-xs">
              <span className={`grid size-6 shrink-0 place-items-center rounded-full sm:size-7 ${n < step ? "bg-ok text-white" : n === step ? "bg-brand text-white" : "bg-line text-muted-foreground"}`}>
                {n < step ? <Check className="size-3.5 sm:size-4" /> : num(n, locale)}
              </span>
              <span className={`truncate ${n === step ? "text-ink" : "text-muted-foreground"}`}>{label}</span>
            </li>
          )
        })}
      </ol>

      {/* Step 1: options */}
      <section className={step === 1 ? "space-y-4" : "hidden"}>
        {vehicle ? (
          <div className="card overflow-hidden">
            {vehicle.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl(vehicle.photo)} alt={bn ? vehicle.titleBn : vehicle.title} className="aspect-[16/9] w-full object-cover" />
            ) : null}
            <div className="p-4">
              <p className="text-xs font-bold text-brand">{name(category)} · {name(offering)}</p>
              <h2 className="display text-xl font-extrabold text-ink">{bn ? vehicle.titleBn : vehicle.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{vehicle.seats} {T("সিট", "seats")}{vehicle.plate ? ` · ${vehicle.plate}` : ""} · {vehicle.owner}</p>
              {route ? (
                <div className="mt-3 rounded-2xl bg-brand-soft p-3 text-sm">
                  <p className="font-extrabold text-ink">{T("রুট প্যাকেজ:", "Route package:")} {route.name}</p>
                  {route.spots ? <p className="mt-0.5 text-muted-foreground">{route.spots}</p> : null}
                  <p className="mt-1 text-xs font-bold text-muted-foreground">{[route.hours, route.capacity].filter(Boolean).join(" · ")}</p>
                  <p className="mt-1 text-lg font-extrabold text-brand">{taka(route.price, locale)}</p>
                  <Link href={`/vehicles/${vehicle.id}`} className="mt-1 inline-block text-xs font-bold text-brand">{T("অন্য রুট বা ঘণ্টায় ভাড়া →", "Other routes or hourly →")}</Link>
                </div>
              ) : null}
              <div className={route ? "hidden" : "mt-3 grid grid-cols-2 gap-2"} role="radiogroup" aria-label={T("ভাড়ার ধরন", "Rental type")}>
                {vehicle.pricePerHour ? (
                  <button type="button" role="radio" aria-checked={rentalUnit === "HOUR"} onClick={() => switchUnit("HOUR")} className="chip justify-center" data-on={rentalUnit === "HOUR"}>
                    {taka(vehicle.pricePerHour, locale)}/{T("ঘণ্টা", "hour")}{vehicle.minHours > 1 ? ` · ${T(`কমপক্ষে ${vehicle.minHours} ঘণ্টা`, `min ${vehicle.minHours} h`)}` : ""}
                  </button>
                ) : null}
                {vehicle.pricePerHalfDay ? (
                  <button type="button" role="radio" aria-checked={rentalUnit === "HALF"} onClick={() => switchUnit("HALF")} className="chip justify-center" data-on={rentalUnit === "HALF"}>
                    {taka(vehicle.pricePerHalfDay, locale)}/{T("হাফ-ডে (৬ ঘণ্টা)", "half-day (6 h)")}
                  </button>
                ) : null}
                {vehicle.pricePerDay ? (
                  <button type="button" role="radio" aria-checked={rentalUnit === "DAY"} onClick={() => switchUnit("DAY")} className="chip justify-center" data-on={rentalUnit === "DAY"}>
                    {taka(vehicle.pricePerDay, locale)}/{T("দিন", "day")}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ) : (
          <div className="card p-4">
            <p className="text-xs font-bold text-brand">{name(category)}</p>
            <h2 className="display text-xl font-extrabold text-ink">{name(offering)}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{bn ? offering.detailBn : offering.detail}</p>
            <p className="mt-2 text-sm font-bold text-ink">
              {quote ? (offering.price ? T(`পরিদর্শন ফি ${taka(offering.price, locale)}, কাজের দাম দেখে জানানো হবে`, `Inspection ${taka(offering.price, locale)}; the job is quoted after a visit`) : T("দাম দেখে জানানো হবে", "Priced after we see the job")) : `${taka(offering.price, locale)} / ${unitLabel(offering.pricing, locale)}`}
            </p>
          </div>
        )}

        {shipSlots && activeShipSlot ? (
          <ShipRouteDateBox
            locale={locale}
            trip={isRoundShip ? "round" : "oneway"}
            goingDate={visitDate}
            returnDate={returnDate}
            minDate={minDay}
            maxDate={maxDay}
            onGoingDateChange={(d) => {
              setVisitDate(d)
              const nextLeft = shipSlots[d]?.classLeft ?? maxQty
              if (nextLeft > 0 && quantity > nextLeft) setQuantity(nextLeft)
            }}
            onReturnDateChange={(d) => {
              setReturnDate(d)
              const nextLeft = Math.min(shipSlots[visitDate]?.classLeft ?? maxQty, shipSlots[d]?.classLeft ?? maxQty)
              if (nextLeft > 0 && quantity > nextLeft) setQuantity(nextLeft)
            }}
            goingLeft={goingShipSlot?.left}
            returnLeft={returnShipSlot?.left}
            dailyLimit={activeShipSlot.limit}
            showTripToggle={false}
          />
        ) : null}

        {quantityJob ? (
          <Counter label={pricing === "PER_ROOM" ? T("কত রুম?", "How many rooms?") : pricing === "PER_PERSON" ? T("কত জনের টিকিট?", "Tickets for how many people?") : pricing === "PER_KG" ? T("আনুমানিক কত কেজি?", "Roughly how many kg?") : pricing === "PER_HOUR" ? T("কত ঘণ্টা?", "How many hours?") : pricing === "PER_DAY" ? T("কত দিন?", "How many days?") : T("কত পিস?", "How many items?")} value={Math.min(quantity, Math.max(minQty, maxQty))} min={minQty} max={Math.max(minQty, maxQty)} onChange={setQuantity} hint={activeShipSlot ? T(`এই তারিখে সর্বোচ্চ ${num(activeShipSlot.classLeft, locale)}টি খালি`, `Up to ${activeShipSlot.classLeft} available on this date`) : minQty > 1 ? T(`সর্বনিম্ন ${minQty}`, `Minimum ${minQty}`) : undefined} />
        ) : null}
        {team ? (
          <>
            <Counter label={T("টিমে কতজন?", "Team size")} value={teamSize} min={1} max={20} onChange={setTeamSize} />
            <Counter label={T("কত দিন?", "How many days?")} value={dayCount} min={1} max={30} onChange={setDayCount} />
          </>
        ) : null}

        {!shipTicket ? (
          <div className="card p-4">
            <label className="label" htmlFor="notes">{custom ? T("আপনার কাজটা লিখুন", "Describe your job") : rental ? T("ট্রিপের কথা (ঐচ্ছিক)", "About the trip (optional)") : T("নোট (ঐচ্ছিক)", "Notes (optional)")}</label>
            <textarea id="notes" name="notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} className="field" placeholder={custom ? T("যেমন: ছাদের টিন ফুটো, বৃষ্টিতে পানি পড়ে, ২ জন লোক লাগবে", "e.g. the roof tin leaks when it rains, need 2 people") : rental ? T("কোথায় যাবেন, কয়জন, কখন", "Where to, how many people, when") : T("সমস্যাটা বা বিশেষ কিছু থাকলে লিখুন", "Describe the problem or anything special")} />
            <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm font-bold text-brand">
              <Camera className="size-4" /> {T("ছবি যোগ করুন (ঐচ্ছিক, ৪টা পর্যন্ত)", "Add photos (optional, up to 4)")}
              <input type="file" name="photos" accept="image/*" multiple className="sr-only" />
            </label>
          </div>
        ) : (
          <input type="hidden" name="notes" value="" />
        )}
      </section>

      {/* Step 2: where & when */}
      <section className={step === 2 ? "space-y-4" : "hidden"}>
        {!shipTicket && user?.addresses.length ? (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {user.addresses.map((a) => (
              <button key={a.id} type="button" onClick={() => applyAddress(a)} className="chip shrink-0" data-on={a.line === addressLine && a.areaId === areaId}>
                <MapPin className="mr-1 size-3.5" /> {a.label}
              </button>
            ))}
          </div>
        ) : null}
        <div className="card space-y-4 p-4">
          {shipTicket ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="contactName">{T("যাত্রীর পুরো নাম", "Passenger full name")}</label>
                  <input id="contactName" name="contactName" value={contactName} onChange={(e) => setContactName(e.target.value)} className="field" placeholder={T("NID / পাসপোর্ট অনুযায়ী পুরো নাম", "Full name as on NID / Passport")} maxLength={80} />
                </div>
                <div>
                  <label className="label" htmlFor="phone">{T("মোবাইল / হোয়াটসঅ্যাপ নম্বর", "Mobile / WhatsApp number")}</label>
                  <input id="phone" name="phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="field" placeholder="01XXXXXXXXX" maxLength={20} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="landmark">{T("ইমেইল (ঐচ্ছিক — কনফার্মেশনের জন্য)", "Email address (optional — for confirmation)")}</label>
                <input id="landmark" name="landmark" type="email" value={landmark} onChange={(e) => setLandmark(e.target.value)} className="field" placeholder="name@example.com" maxLength={120} />
              </div>
              <input type="hidden" name="addressLine" value={addressLine} />

              <DocumentDrop
                name="photos"
                max={4}
                required={false}
                onCountChange={setNidCount}
                label={T("জাতীয় পরিচয়পত্র (NID) / পাসপোর্টের ছবি বা PDF", "NID Card / Passport Photo or PDF")}
                hint={T("NID-এর ছবি তুলুন বা PDF আপলোড করুন · JPG, PNG, WebP বা PDF · সর্বোচ্চ ৪টি (প্রতিটি ৫ MB-এর কম)", "Upload NID / Passport photo or PDF · JPG, PNG, WebP or PDF · up to 4 files (under 5 MB each)")}
                note={T("আপনার NID শুধু HANDYO অফিস ও শিপ কর্তৃপক্ষ টিকিট কনফার্মেশনের জন্য যাচাই করবে।", "Your NID is securely reviewed only by HANDYO & ship authority for ticket confirmation.")}
                choose={T("NID ছবি / PDF আপলোড করুন", "Upload NID Photo / PDF")}
                empty={T("এখনো কোনো NID ফাইল যোগ করা হয়নি", "No NID photo or PDF uploaded yet")}
              />

              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs leading-relaxed text-emerald-950">
                <p className="flex items-center gap-1.5 font-extrabold text-emerald-900">
                  <Ticket className="size-4 shrink-0 text-emerald-700" aria-hidden />
                  {T("কনফার্মেশন ও কাউন্টার থেকে টিকিট সংগ্রহ", "Confirmation & Counter Ticket Collection")}
                </p>
                <p className="mt-1">
                  {T(
                    "বুকিং জমা দেওয়ার পর আমাদের টিম আপনার NID যাচাই করে ইমেইল ও হোয়াটসঅ্যাপে কনফার্মেশন পাঠিয়ে দেবে। যাত্রার দিন আমাদের নির্ধারিত কাউন্টারে এসে মূল বোর্ডিং টিকিট সংগ্রহ করবেন।",
                    "After you submit, our team verifies your NID and sends confirmation via WhatsApp & Email. On your travel day, collect your physical boarding ticket from our designated counter.",
                  )}
                </p>
                {shipCounter ? (
                  <p className="mt-1.5 font-bold text-emerald-900">
                    {T("কাউন্টার:", "Counter:")} {shipCounter}
                  </p>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="label" htmlFor="area">{rental ? T("পিকআপ এলাকা", "Pickup area") : T("এলাকা", "Area")} <span className="font-normal text-muted-foreground">· {T(`শুধু ${shop.cityBn}`, `${shop.city} only`)}</span></label>
                <select id="area" value={areaId} onChange={(e) => setAreaId(e.target.value)} className="field">
                  <option value="">{T("এলাকা বেছে নিন", "Choose an area")}</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>{name(a)}{a.charge ? ` (+${taka(a.charge, locale)})` : ""}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="addressLine">{rental ? T("পিকআপ পয়েন্ট (হোটেল/বাসা)", "Pickup point (hotel/home)") : T("ঠিকানা", "Address")}</label>
                <input id="addressLine" name="addressLine" value={addressLine} onChange={(e) => setAddressLine(e.target.value)} className="field" placeholder={rental ? T("হোটেলের নাম বা বাসার ঠিকানা", "Hotel name or home address") : T("বাড়ি নম্বর, রোড, ফ্লোর", "House, road, floor")} maxLength={200} />
              </div>
              <div>
                <label className="label" htmlFor="landmark">{rental ? T("গেট বা ল্যান্ডমার্ক", "Gate or landmark") : T("বাড়ি বা ল্যান্ডমার্ক", "House or landmark")}</label>
                <input id="landmark" name="landmark" value={landmark} onChange={(e) => setLandmark(e.target.value)} className="field" placeholder={rental ? T("যেমন: হোটেলের মেইন গেট, রিসেপশনে বলবেন", "e.g. hotel main gate, ask at reception") : T("যেমন: মসজিদের পাশে, নীল গেট", "e.g. next to the mosque, blue gate")} maxLength={120} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="phone">{T("মোবাইল নম্বর", "Mobile number")}</label>
                  <input id="phone" name="phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="field" placeholder="01XXXXXXXXX" maxLength={20} />
                </div>
                <div>
                  <label className="label" htmlFor="contactName">{T("নাম", "Name")}</label>
                  <input id="contactName" name="contactName" value={contactName} onChange={(e) => setContactName(e.target.value)} className="field" placeholder={T("যার সাথে যোগাযোগ হবে", "Who we should ask for")} maxLength={80} />
                </div>
              </div>
            </>
          )}
        </div>
        <div className="card p-4">
          {!shipTicket ? (
            <>
              <p className="label">{rental ? T("কোন দিন লাগবে?", "Which day?") : T("তারিখ", "Date")}</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {days.map((d) => (
                  <button key={d} type="button" onClick={() => setVisitDate(d)} className="chip shrink-0" data-on={d === visitDate}>
                    {formatDay(d, locale)}
                  </button>
                ))}
              </div>
            </>
          ) : null}
          <p className={shipTicket ? "label" : "label mt-4"}>{shipTicket ? T("শিপ ছাড়ার সময়", "Departure time") : rental ? T("পিকআপ সময়", "Pickup time") : T("সময়", "Time slot")}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {slots.map((s) => (
              <button key={s} type="button" onClick={() => setVisitSlot(s)} className="chip justify-center" data-on={s === visitSlot}>
                {shipTicket && s === "07:00 AM" ? T("সকাল ৭:০০ (নুনিয়ারছড়া ঘাট)", "7:00 AM (Nuniarchhara)") : s}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Step 3: confirm */}
      <section className={step === 3 ? "space-y-4" : "hidden"}>
        <div className="card divide-y divide-line p-4 text-[15px]">
          <Line k={T("সেবা", "Service")} v={`${name(category)} · ${name(offering)}`} />
          {vehicle ? <Line k={T("গাড়ি", "Vehicle")} v={`${bn ? vehicle.titleBn : vehicle.title} · ${taka(unitPrice, locale)}/${unitText}`} /> : null}
          {route ? <Line k={T("রুট", "Route")} v={`${route.name}${route.hours ? ` · ${route.hours}` : ""}`} /> : null}
          <Line k={T("শাখা", "Branch")} v={city} />
          {quantityJob ? <Line k={T("পরিমাণ", "Quantity")} v={`${Math.max(minQty, quantity)} ${unitLabel(pricing, locale)}${team ? ` × ${dayCount} ${T("দিন", "days")} · ${teamSize} ${T("জন", "people")}` : ""}`} /> : null}
          {!shipTicket ? <Line k={rental ? T("পিকআপ এলাকা", "Pickup area") : T("এলাকা", "Area")} v={area ? name(area) : "—"} /> : null}
          {!shipTicket ? <Line k={rental ? T("পিকআপ", "Pickup") : T("ঠিকানা", "Address")} v={`${addressLine}${landmark ? `, ${landmark}` : ""}`} /> : null}
          {shipTicket ? <Line k={T("রুট", "Route")} v={T("কক্সবাজার ⇄ সেন্ট মার্টিন", "Cox’s Bazar ⇄ Saint Martin")} /> : null}
          <Line k={shipTicket ? T("যাওয়ার তারিখ", "Going Date") : rental ? T("পিকআপ সময়", "Pickup time") : T("সময়", "When")} v={`${formatDay(visitDate, locale)} · ${shipTicket && visitSlot === "07:00 AM" ? T("সকাল ৭:০০", "7:00 AM") : visitSlot}`} />
          {isRoundShip && returnDate ? <Line k={T("ফেরার তারিখ", "Return Date")} v={formatDay(returnDate, locale)} /> : null}
          <Line k={T("যোগাযোগ", "Contact")} v={`${contactName || "—"} · ${phone}`} />
          {shipTicket && landmark.trim() ? <Line k={T("ইমেইল", "Email")} v={landmark.trim()} /> : null}
          {shipTicket ? <Line k={T("NID ডকুমেন্ট", "NID Document")} v={T(`${num(nidCount, locale)}টি ফাইল সংযুক্ত`, `${nidCount} file${nidCount === 1 ? "" : "s"} attached`)} /> : null}
          {shipTicket ? <Line k={T("টিকিট সংগ্রহ", "Ticket pickup")} v={shipCounter || T("HANDYO কাউন্টার (কনফার্মেশন ইমেইল ও হোয়াটসঅ্যাপে)", "HANDYO Counter (confirmation via WhatsApp & Email)")} /> : null}
          {notes ? <Line k={T("নোট", "Notes")} v={notes} /> : null}
          {coupon ? <Line k={T("ছাড়", "Discount")} v={`${coupon.code} · −${taka(discount, locale)}`} /> : null}
        </div>
        {shipTicket ? (
          <div className="flex items-start gap-2.5 rounded-2xl bg-brand-soft/70 p-3.5 text-xs font-semibold text-ink ring-1 ring-brand/15">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <span>{T("বুকিং কনফার্ম করার পর আপনার ইমেইল ও হোয়াটসঅ্যাপে কনফার্মেশন পাঠানো হবে এবং আমাদের নির্ধারিত কাউন্টার থেকে মূল টিকিট সংগ্রহ করবেন।", "Once confirmed, we'll send your confirmation on WhatsApp & Email and you'll collect your physical ticket at our designated counter.")}</span>
          </div>
        ) : null}

        {!quote || offering.price ? (
          <div className="card p-4">
            <label className="label" htmlFor="coupon">{T("কুপন / ডিসকাউন্ট কোড (থাকলে)", "Coupon / discount code (optional)")}</label>
            <div className="flex gap-2">
              <input id="coupon" value={couponCode} onChange={(e) => { setCouponCode(e.target.value.toUpperCase()); if (coupon) { setCoupon(null); setCouponNote("") } }} className="field flex-1 uppercase" placeholder="HANDYO10" maxLength={20} autoCapitalize="characters" />
              <button type="button" onClick={applyCoupon} disabled={checkingCoupon || !couponCode.trim()} className="btn-soft shrink-0 px-4">{checkingCoupon ? "…" : T("প্রয়োগ", "Apply")}</button>
            </div>
            {coupon ? <p className="mt-2 text-sm font-semibold text-ok">✓ {coupon.label} · {T(`−${taka(discount, locale)}`, `−${taka(discount, locale)}`)}</p> : null}
            {couponNote ? <p className="mt-2 text-sm font-semibold text-danger">{couponNote}</p> : null}
          </div>
        ) : null}

        <div className="card p-4">
          <p className="label">{T("কীভাবে টাকা দেবেন?", "How will you pay?")}</p>
          <div className="grid gap-2">
            {payments.map((p) => (
              <label key={p.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${payment === p.id ? "border-brand bg-brand-soft" : "border-line"}`}>
                <input type="radio" name="payment-choice" checked={payment === p.id} onChange={() => setPayment(p.id)} className="mt-1 accent-[var(--brand)]" />
                <span>
                  <span className="block font-bold text-ink">{bn ? p.labelBn : p.label}</span>
                  <span className="block text-xs text-muted-foreground">{bn ? p.hintBn : p.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </div>

        {!user ? (
          <div className="card p-4">
            <p className="font-extrabold text-ink">{T("মোবাইল নম্বর যাচাই", "Verify your mobile")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{T(`${phone} নম্বরে একটা ৬ সংখ্যার কোড পাঠাব। অ্যাকাউন্ট খোলা লাগবে না।`, `We'll text a 6-digit code to ${phone}. No account needed.`)}</p>
            <input type="hidden" name="name" value={contactName} />
            <div className="mt-3 flex gap-2">
              <input name="otp" inputMode="numeric" maxLength={6} pattern="\d{6}" placeholder="______" className="field flex-1 text-center text-lg tracking-[0.5em]" disabled={!otpSent} />
              <button type="button" onClick={sendCode} disabled={sending} className="btn-soft shrink-0 px-4">{sending ? "…" : otpSent ? T("আবার পাঠান", "Resend") : T("কোড পাঠান", "Send code")}</button>
            </div>
            {otpNote ? <p className="mt-2 text-sm font-semibold text-brand">{otpNote}</p> : null}
          </div>
        ) : null}
      </section>

      {problem ? <p role="alert" className="mt-3 rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm font-semibold text-danger">{problem}</p> : null}

      {/* Sticky thumb-friendly bar on mobile (BottomNav steps aside on /book/*); clean inline card on desktop */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-3.5 pt-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom))] shadow-[0_-10px_28px_rgba(6,21,46,0.1)] backdrop-blur md:static md:mt-4 md:rounded-2xl md:border-0 md:bg-[linear-gradient(135deg,#ffffff,#f4f8ff)] md:p-4 md:shadow-[0_12px_30px_rgba(6,21,46,0.08)] md:ring-1 md:ring-brand/15">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold tracking-wide text-muted-foreground uppercase sm:text-[11px]">
              {shipTicket ? T("মোট ভাড়া", "Total fare") : quote ? T("আনুমানিক", "Estimate") : T("আনুমানিক দাম", "Estimated price")}
            </p>
            <p className="truncate text-lg font-extrabold text-ink sm:text-xl">
              {quote && !offering.price ? T("দেখে জানাব", "Quoted on site") : discount ? <><span className="mr-1.5 text-xs font-semibold text-muted-foreground line-through sm:mr-2 sm:text-sm">{taka(price.total, locale)}</span>{taka(payable, locale)}</> : taka(price.total, locale)}
              {!shipTicket && area?.charge ? <span className="ml-1 hidden text-xs font-semibold text-muted-foreground sm:inline">({rental ? T("পিকআপ চার্জসহ", "incl. pickup charge") : T("ভিজিট চার্জসহ", "incl. visit charge")})</span> : null}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {step > 1 ? (
              <button type="button" onClick={() => { setProblem(""); setStep((s) => s - 1) }} className="btn-ghost h-11 px-3 text-sm sm:px-4" aria-label="Back">
                <ChevronLeft className="size-4" /> <span className="hidden sm:inline">{T("পেছনে", "Back")}</span>
              </button>
            ) : null}
            {step < 3 ? (
              <button type="button" onClick={next} className="btn-primary h-11 px-5 text-sm font-extrabold sm:px-6">
                {shipTicket && step === 1 ? T("যাত্রীর তথ্য দিন →", "Continue →") : T("পরের ধাপ →", "Next →")}
              </button>
            ) : (
              <SubmitButton className="btn-primary h-11 px-5 text-sm font-extrabold sm:px-6" pendingText={T("বুক হচ্ছে…", "Booking…")}>
                {T("বুকিং নিশ্চিত করুন", "Confirm booking")}
              </SubmitButton>
            )}
          </div>
        </div>
      </div>
    </ActionForm>
  )
}

function Counter({ label, value, min, max, onChange, hint }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; hint?: string }) {
  return (
    <div className="card flex items-center justify-between gap-3 p-4">
      <div>
        <p className="font-bold text-ink">{label}</p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} className="grid size-10 place-items-center rounded-full bg-canvas text-xl font-bold ring-1 ring-line">−</button>
        <input type="number" value={value} min={min} max={max} onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || min)))} className="h-10 w-16 rounded-xl border border-line text-center font-extrabold" />
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} className="grid size-10 place-items-center rounded-full bg-brand text-xl font-bold text-white">+</button>
      </div>
    </div>
  )
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 py-2.5">
      <span className="shrink-0 text-muted-foreground">{k}</span>
      <span className="text-right font-semibold text-ink">{v}</span>
    </div>
  )
}
