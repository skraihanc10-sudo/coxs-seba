import { Mail, MessageCircle, Navigation, Phone, Ticket } from "lucide-react"
import type { BookingFull } from "@/lib/bookings"
import { billFor, unitLabel, usesQuantity } from "@/lib/pricing"
import { formatDay, mapsUrl, taka, telHref, whatsappHref, type Locale } from "@/lib/format"
import { named, pick } from "@/lib/i18n"
import { paymentProvider } from "@/lib/payments"
import { photoUrl, photosOf, vehicleName } from "@/lib/vehicles"
import { isRoundShipSlug, parseShipBookingNotes, shipGenderLabel, shipIdTypeLabel, shipRouteLabel } from "@/lib/ship-meta"
import { Avatar, Photos, Row } from "@/components/bits"

/** The facts of a booking: where, when, what, how much. Shared by every panel. */
export function BookingFacts({
  booking,
  locale,
  showCustomer = false,
  shipCounter,
  shipCounterBn,
}: {
  booking: BookingFull
  locale: Locale
  showCustomer?: boolean
  shipCounter?: string
  shipCounterBn?: string
}) {
  const b = booking
  const bill = b.finalPrice ?? billFor(b)
  const pay = paymentProvider(b.paymentMethod)
  const rental = b.category.flow === "RENTAL"
  const stay = b.category.flow === "STAY"
  const shopOrder = b.category.flow === "SHOP"
  const shipTicket = b.category.slug === "saint-martin-ship"
  const shipMeta = shipTicket ? parseShipBookingNotes(b.notes) : null
  const displayNotes = shipTicket ? (shipMeta?.userNote ?? "") : b.notes
  const shipIsRound = shipTicket && (shipMeta?.tripType ? shipMeta.tripType === "round" : isRoundShipSlug(b.offering.slug))
  const shipRouteDir = shipMeta?.routeDir ?? (shipIsRound ? "round" : "coxToSm")
  return (
    <div className="divide-y divide-line">
      {showCustomer ? (
        <Row label={pick(locale, "কাস্টমার", "Customer")}>
          {b.contactName || b.customer.name}
          <a href={telHref(b.phone)} className="ml-2 inline-flex items-center gap-1 text-brand"><Phone className="size-3.5" />{b.phone}</a>
        </Row>
      ) : null}
      <Row label={pick(locale, "সেবা", "Service")}>{named(locale, b.category)} · {named(locale, b.offering)}</Row>
      {b.vehicle ? (
        <Row label={pick(locale, "গাড়ি", "Vehicle")}>
          <span className="inline-flex items-center gap-2">
            {photosOf(b.vehicle)[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl(photosOf(b.vehicle)[0])} alt={vehicleName(b.vehicle, locale)} className="size-12 rounded-lg object-cover ring-1 ring-line" />
            ) : null}
            <span>
              {vehicleName(b.vehicle, locale)}
              {b.vehicle.plate ? <span className="block text-xs font-normal text-muted-foreground">{b.vehicle.plate}</span> : null}
            </span>
          </span>
        </Row>
      ) : null}
      {b.routeName ? <Row label={pick(locale, "রুট প্যাকেজ", "Route package")}>{b.routeName}</Row> : null}
      {b.items.length ? (
        <div className="py-3">
          <p className="mb-2 text-sm text-muted-foreground">{pick(locale, "পণ্য", "Items")}{b.store ? <span className="ml-1 font-bold text-ink">· {locale === "bn" ? b.store.nameBn || b.store.name : b.store.name || b.store.nameBn}</span> : null}</p>
          <ul className="divide-y divide-line rounded-xl bg-canvas px-3">
            {b.items.map((it) => (
              <li key={it.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0"><span className="font-bold text-ink">{locale === "bn" ? it.nameBn || it.name : it.name || it.nameBn}</span>{it.label ? <span className="text-muted-foreground"> · {it.label}</span> : null}<span className="text-muted-foreground"> × {it.qty}</span></span>
                <span className="shrink-0 font-bold text-ink">{taka(it.lineTotal, locale)}</span>
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 py-2 text-sm"><span className="text-muted-foreground">{pick(locale, "সাবটোটাল", "Subtotal")}</span><span className="font-bold text-ink">{taka(b.unitPrice, locale)}</span></li>
            <li className="flex items-center justify-between gap-3 py-2 text-sm"><span className="text-muted-foreground">{pick(locale, "ডেলিভারি চার্জ", "Delivery charge")}</span><span className="font-bold text-ink">{b.visitCharge ? taka(b.visitCharge, locale) : pick(locale, "ফ্রি", "Free")}</span></li>
          </ul>
        </div>
      ) : null}
      {b.property ? (
        <Row label={pick(locale, "রিসোর্ট / হোটেল", "Resort / hotel")}>
          <span className="inline-flex items-center gap-2">
            {b.property.photos.split(",")[0]?.trim() ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl(b.property.photos.split(",")[0].trim())} alt="" className="size-12 rounded-lg object-cover ring-1 ring-line" />
            ) : null}
            <span>
              {locale === "bn" ? b.property.nameBn || b.property.name : b.property.name || b.property.nameBn}
              <span className="block text-xs font-normal text-muted-foreground">{locale === "bn" ? b.property.addressBn || b.property.address : b.property.address || b.property.addressBn}</span>
            </span>
          </span>
        </Row>
      ) : null}
      {stay ? (
        <>
          <Row label={pick(locale, "রুম", "Rooms")}>{b.roomType ? `${b.roomType.name} × ${b.rooms}` : b.rooms} <span className="font-normal text-muted-foreground">· {b.guests} {pick(locale, "জন", "guests")}</span></Row>
          <Row label={pick(locale, "চেক-ইন → চেক-আউট", "Check-in → check-out")}>
            {formatDay(b.visitDate, locale)} → {b.checkOut ? formatDay(b.checkOut, locale) : "—"}
            <span className="block text-xs font-normal text-muted-foreground">{b.nights} {pick(locale, "রাত", "nights")}{b.property ? ` · ${pick(locale, "চেক-ইন", "check-in")} ${b.property.checkIn}, ${pick(locale, "চেক-আউট", "check-out")} ${b.property.checkOut}` : ""} · {b.nights} × {taka(b.unitPrice, locale)}</span>
          </Row>
        </>
      ) : null}
      {shipTicket ? (
        <>
          <Row label={pick(locale, "ট্রিপ ও রুট", "Trip & Route")}>
            {shipRouteLabel(shipRouteDir, locale)}
          </Row>
          <Row label={shipIsRound ? pick(locale, "যাওয়ার তারিখ", "Going Date") : pick(locale, "যাত্রার তারিখ", "Journey Date")}>
            {formatDay(b.visitDate, locale)} · {b.visitSlot === "07:00 AM" ? pick(locale, "সকাল ৭:০০ (নুনিয়ারছড়া ঘাট)", "7:00 AM (Nuniarchhara)") : b.visitSlot}
          </Row>
          {b.checkOut ? <Row label={pick(locale, "ফেরার তারিখ", "Return Date")}>{formatDay(b.checkOut, locale)}</Row> : null}
          {shipMeta?.gender ? (
            <Row label={pick(locale, "লিঙ্গ", "Gender")}>{shipGenderLabel(shipMeta.gender, locale)}</Row>
          ) : null}
          {shipMeta?.dob ? (
            <Row label={pick(locale, "জন্ম তারিখ", "Date of birth")}>{formatDay(shipMeta.dob, locale)}</Row>
          ) : null}
          {shipMeta?.idNumber ? (
            <Row label={pick(locale, "পরিচয়পত্র নম্বর", "ID Document")}>
              {shipIdTypeLabel(shipMeta.idType || "NID", locale)} · <span className="font-mono font-bold">{shipMeta.idNumber}</span>
            </Row>
          ) : null}
          {shipMeta?.nationality ? (
            <Row label={pick(locale, "জাতীয়তা", "Nationality")}>{shipMeta.nationality}</Row>
          ) : null}
          {shipMeta?.address ? (
            <Row label={pick(locale, "ঠিকানা", "Address")}>{shipMeta.address}</Row>
          ) : null}
          {shipMeta?.companions ? (
            <Row label={pick(locale, "অন্যান্য যাত্রী", "Other passengers")}>
              <span className="font-normal">{shipMeta.companions}</span>
            </Row>
          ) : null}
          {b.landmark && b.landmark.includes("@") ? (
            <Row label={pick(locale, "যাত্রীর ইমেইল", "Passenger Email")}>
              <a href={`mailto:${b.landmark}`} className="text-brand underline">{b.landmark}</a>
            </Row>
          ) : null}
          <Row label={pick(locale, "টিকিট সংগ্রহ", "Ticket collection")}>
            <span className="inline-flex items-start gap-1.5 text-emerald-800">
              <Ticket className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                {shipCounter ? <span className="block font-bold text-ink">{shipCounter}</span> : null}
                {pick(locale, "কনফার্মেশন হোয়াটসঅ্যাপ ও ইমেইলে পাঠানো হবে; আমাদের নির্ধারিত কাউন্টার থেকে মূল টিকিট সংগ্রহ করুন।", "Confirmation sent via WhatsApp & Email; collect your physical boarding ticket from our designated counter.")}
              </span>
            </span>
          </Row>
        </>
      ) : null}
      {usesQuantity(b.pricing) && !stay ? (
        <Row label={pick(locale, "পরিমাণ", "Quantity")}>
          {b.quantity} {unitLabel(b.pricing, locale)}
          {b.category.flow === "TEAM" ? ` × ${b.days} ${pick(locale, "দিন", "days")} · ${b.teamSize} ${pick(locale, "জন", "people")}` : ""}
          {b.pricing === "PER_DAY" || b.pricing === "PER_HOUR" ? <span className="block text-xs font-normal text-muted-foreground">{b.quantity} × {taka(b.unitPrice, locale)}/{unitLabel(b.pricing, locale)}</span> : null}
        </Row>
      ) : null}
      {!shopOrder && !shipTicket ? <Row label={rental ? pick(locale, "পিকআপ এলাকা", "Pickup area") : pick(locale, "এলাকা", "Area")}>{named(locale, b.area)}</Row> : null}
      {!stay && !shipTicket ? <Row label={rental ? pick(locale, "পিকআপ", "Pickup") : shopOrder ? pick(locale, "ডেলিভারি ঠিকানা", "Delivery address") : pick(locale, "ঠিকানা", "Address")}>
        <span className="block">{b.addressLine}</span>
        {b.landmark ? <span className="block text-xs font-normal text-muted-foreground">{b.landmark}</span> : null}
        <a href={mapsUrl(`${b.addressLine}, ${b.area.name}`)} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-brand"><Navigation className="size-3" /> {pick(locale, "ম্যাপে দেখুন", "Open in Maps")}</a>
      </Row> : null}
      {!stay && !shopOrder && !shipTicket ? <Row label={rental ? pick(locale, "পিকআপ সময়", "Pickup time") : pick(locale, "সময়", "When")}>{formatDay(b.visitDate, locale)} · {b.visitSlot}</Row> : null}
      {shopOrder ? <Row label={pick(locale, "অর্ডারের তারিখ", "Ordered on")}>{formatDay(b.visitDate, locale)}</Row> : null}
      {displayNotes ? <Row label={pick(locale, "নোট", "Notes")}><span className="whitespace-pre-wrap font-normal">{displayNotes}</span></Row> : null}
      {b.extraCharge ? (
        <li className="flex items-center justify-between gap-3 py-2 text-sm"><span className="text-muted-foreground">{b.extraCharge > 0 ? pick(locale, "এক্সট্রা চার্জ", "Extra charge") : pick(locale, "কমানো হয়েছে", "Reduction")}{b.extraNote ? <span className="block text-xs">{b.extraNote}</span> : null}</span><span className={`font-bold ${b.extraCharge > 0 ? "text-ink" : "text-ok"}`}>{b.extraCharge > 0 ? "+" : "−"}{taka(Math.abs(b.extraCharge), locale)}</span></li>
      ) : null}
      {b.discount > 0 ? (
        <Row label={pick(locale, "ছাড়", "Discount")}>
          <span className="text-ok">−{taka(b.discount, locale)}</span>
          {b.couponCode ? <span className="ml-1 font-mono text-xs font-normal text-muted-foreground">({b.couponCode})</span> : null}
        </Row>
      ) : null}
      <Row label={b.status === "COMPLETED" ? pick(locale, "বিল", "Bill") : pick(locale, "আনুমানিক দাম", "Estimate")}>
        {b.pricing === "QUOTE" && b.quoteStatus !== "ACCEPTED" && !b.finalPrice ? (
          <span>{b.unitPrice ? pick(locale, `পরিদর্শন ${taka(b.unitPrice, locale)}`, `Inspection ${taka(b.unitPrice, locale)}`) : pick(locale, "দেখে জানানো হবে", "Quoted on site")}{b.visitCharge ? ` + ${taka(b.visitCharge, locale)}` : ""}</span>
        ) : (
          <span className="text-base">{taka(bill, locale)}</span>
        )}
        {b.visitCharge && b.status !== "COMPLETED" ? <span className="block text-xs font-normal text-muted-foreground">{shopOrder ? pick(locale, `ডেলিভারি চার্জ ${taka(b.visitCharge, locale)} সহ`, `incl. ${taka(b.visitCharge, locale)} delivery`) : pick(locale, `ভিজিট চার্জ ${taka(b.visitCharge, locale)} সহ`, `incl. ${taka(b.visitCharge, locale)} visit charge`)}</span> : null}
      </Row>
      <Row label={pick(locale, "পেমেন্ট", "Payment")}>
        {pay ? (locale === "bn" ? pay.labelBn : pay.label) : b.paymentMethod} · {b.paymentStatus === "PAID" ? <span className="text-ok">{pick(locale, "পরিশোধিত", "Paid")}</span> : <span className="text-amber-600">{pick(locale, "বাকি", "Due")}</span>}
      </Row>
      {b.photos.length ? (
        <div className="py-3">
          <p className="mb-2 text-sm font-bold text-ink">{shipTicket ? pick(locale, "যাত্রীর NID / পাসপোর্ট (ছবি বা PDF)", "Passenger NID / Passport (Photo or PDF)") : pick(locale, "ছবি", "Photos")}</p>
          <Photos photos={b.photos} locale={locale} docLabel={shipTicket ? "NID" : undefined} />
        </div>
      ) : null}
      {shipTicket && showCustomer ? (() => {
        const passengerEmail = b.landmark && b.landmark.includes("@") ? b.landmark.trim() : (b.customer.email || "")
        const confirmMsg = [
          `আসসালামু আলাইকুম ${b.contactName || b.customer.name},`,
          `আপনার ST Nijhum Dwip Cruise শিপ টিকিট বুকিং কনফার্ম হয়েছে!`,
          `বুকিং কোড: ${b.code}`,
          `রুট: ${shipRouteLabel(shipRouteDir, "bn")}`,
          `ক্লাস: ${b.offering.nameBn}`,
          `যাওয়ার তারিখ: ${b.visitDate} (সকাল ৭:০০, বিআইডব্লিউটিএ নুনিয়ারছড়া ঘাট)`,
          ...(b.checkOut ? [`ফেরার তারিখ: ${b.checkOut}`] : []),
          ...(shipMeta?.idNumber ? [`পরিচয়পত্র: ${shipIdTypeLabel(shipMeta.idType || "NID", "bn")} — ${shipMeta.idNumber}`] : []),
          `পরিমাণ: ${b.quantity} ${unitLabel(b.pricing, "bn")}`,
          `মোট ভাড়া: ৳${bill}`,
          `টিকিট সংগ্রহের কাউন্টার: ${shipCounterBn || shipCounter || "HANDYO শিপ টিকিট কাউন্টার, নুনিয়ারছড়া ঘাট / কলাতলী, কক্সবাজার"}`,
          `অনুগ্রহ করে যাত্রার কমপক্ষে ১ ঘণ্টা আগে মূল NID/পাসপোর্টসহ ঘাটে উপস্থিত থাকবেন এবং আমাদের কাউন্টার থেকে মূল বোর্ডিং টিকিট সংগ্রহ করবেন।`,
          `হেল্পলাইন: 01729666003 · HANDYO`,
        ].join("\n")
        const mailSubject = `HANDYO Ship Ticket Confirmed — ${b.code} (ST Nijhum Dwip Cruise)`
        return (
          <div className="py-3">
            <p className="mb-2 text-xs font-extrabold tracking-wide text-brand uppercase">
              {pick(locale, "কাস্টমারকে কনফার্মেশন ও কাউন্টার তথ্য পাঠান", "Send confirmation & counter pickup info")}
            </p>
            <div className="flex flex-wrap gap-2">
              <a href={whatsappHref(b.phone, confirmMsg)} target="_blank" rel="noreferrer" className="btn-primary h-10 px-4 text-xs">
                <MessageCircle className="size-4" aria-hidden /> {pick(locale, "WhatsApp-এ কনফার্মেশন পাঠান", "Send WhatsApp Confirmation")}
              </a>
              {passengerEmail ? (
                <a href={`mailto:${passengerEmail}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(confirmMsg)}`} className="btn-soft h-10 px-4 text-xs">
                  <Mail className="size-4" aria-hidden /> {pick(locale, "ইমেইলে কনফার্মেশন পাঠান", "Send Email Confirmation")}
                </a>
              ) : null}
            </div>
          </div>
        )
      })() : null}
    </div>
  )
}

export function WorkerCard({ booking, locale }: { booking: BookingFull; locale: Locale }) {
  const w = booking.worker
  if (!w) return null
  return (
    <div className="card flex items-center gap-3 p-4">
      <Avatar name={w.user.name} src={w.photo || undefined} size={52} />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-muted-foreground uppercase">{pick(locale, "আপনার কর্মী", "Your worker")}</p>
        <p className="truncate font-extrabold text-ink">{w.user.name}</p>
        <p className="text-xs text-muted-foreground">★ {w.rating ? w.rating.toFixed(1) : "—"} · {w.ratingCount} {pick(locale, "রিভিউ", "reviews")}</p>
      </div>
      {w.user.phone ? (
        <a href={telHref(w.user.phone)} className="btn-soft h-10 px-3 text-sm"><Phone className="size-4" /> {pick(locale, "কল", "Call")}</a>
      ) : null}
    </div>
  )
}
