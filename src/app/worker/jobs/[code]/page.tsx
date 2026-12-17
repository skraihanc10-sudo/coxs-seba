import { notFound } from "next/navigation"
import { Camera, Phone } from "lucide-react"
import { requireUser, getLocale } from "@/lib/auth"
import { flowOf } from "@/lib/bookings"
import { isOpen, workerButton, workerNext } from "@/lib/booking-flow"
import { AppError } from "@/lib/errors"
import { taka, telHref } from "@/lib/format"
import { named, pick } from "@/lib/i18n"
import { billFor, unitLabel, usesQuantity } from "@/lib/pricing"
import { PAYMENT_PROVIDERS } from "@/lib/payments"
import { bookingChat } from "@/lib/support"
import { vehicleName } from "@/lib/vehicles"
import { moveBookingAction, recordPaymentAction, sendQuoteAction, setQuantityAction, uploadPhotosAction } from "@/actions/booking"
import { requestCancelAction, requestExtraAction } from "@/actions/partners"
import { requestsOf } from "@/lib/partners"
import { sendBookingMessageAction } from "@/actions/support"
import { ActionForm, SubmitButton } from "@/components/forms"
import { Composer, MessageList } from "@/components/chat-pane"
import { PageHeader, Section, StatusPill } from "@/components/bits"
import { Timeline } from "@/components/booking/timeline"
import { BookingFacts } from "@/components/booking/details"
import { getSettings } from "@/lib/settings"

export default async function WorkerJobPage({ params }: { params: Promise<{ code: string }> }) {
  const [{ code }, locale] = await Promise.all([params, getLocale()])
  const user = await requireUser(["WORKER"], `/worker/jobs/${code}`)
  let data
  try {
    data = await bookingChat(user, code)
  } catch (error) {
    if (error instanceof AppError) notFound()
    throw error
  }
  const { booking: b, thread } = data
  const isShip = b.category.slug === "saint-martin-ship"
  const [reqList, shipSettings] = await Promise.all([
    requestsOf(b.id),
    isShip ? getSettings("shop_coxs_sadar") : Promise.resolve(null),
  ])
  const pendingRequests = reqList.filter((r) => r.status === "PENDING")
  const shipCounter = shipSettings ? (locale === "bn" ? shipSettings.shipCounterBn : shipSettings.shipCounterEn) : undefined
  const flow = flowOf(b)
  const next = workerNext(flow, b.status)
  const open = isOpen(b.status)
  const quoteNeeded = b.pricing === "QUOTE" && b.quoteStatus !== "ACCEPTED" && open
  const blockedByQuote = next === "IN_PROGRESS" && b.pricing === "QUOTE" && b.quoteStatus !== "ACCEPTED"
  const rental = b.category.flow === "RENTAL"

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader back="/worker" title={named(locale, b.offering)} sub={`${b.code} · ${named(locale, b.category)}`} action={<StatusPill status={b.status} locale={locale} flow={b.category.flow} className="mt-1" />} />

      {/* Customer + call */}
      <div className="card flex items-center gap-3 p-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-muted-foreground uppercase">{pick(locale, "কাস্টমার", "Customer")}</p>
          <p className="truncate font-extrabold text-ink">{b.contactName || b.customer.name}</p>
          <p className="text-xs text-muted-foreground">{b.visitSlot} · {named(locale, b.area)}</p>
          {rental ? <p className="mt-1 text-xs text-muted-foreground"><span className="font-bold text-ink">{pick(locale, "পিকআপ পয়েন্ট", "Pickup point")}:</span> {b.addressLine}</p> : null}
          {b.vehicle ? <p className="mt-1 text-xs text-muted-foreground"><span className="font-bold text-ink">{pick(locale, "গাড়ি", "Vehicle")}:</span> {vehicleName(b.vehicle, locale)}{b.vehicle.plate ? ` · ${b.vehicle.plate}` : ""}</p> : null}
          {b.property ? <p className="mt-1 text-xs text-muted-foreground"><span className="font-bold text-ink">{pick(locale, "রিসোর্ট", "Property")}:</span> {locale === "bn" ? b.property.nameBn || b.property.name : b.property.name || b.property.nameBn}{b.roomType ? ` · ${b.roomType.name} × ${b.rooms}` : ""} · {b.nights} {pick(locale, "রাত", "nights")}</p> : null}
        </div>
        <a href={telHref(b.phone)} className="btn-primary h-11 px-4"><Phone className="size-4" /> {pick(locale, "কল", "Call")}</a>
      </div>

      {/* The big button */}
      {next ? (
        <ActionForm action={moveBookingAction} resetOnSuccess={false}>
          <input type="hidden" name="code" value={b.code} />
          <input type="hidden" name="to" value={next} />
          {blockedByQuote ? (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-center text-sm font-bold text-amber-800">{pick(locale, "আগে দাম পাঠান। কাস্টমার মেনে নিলে কাজ শুরু করা যাবে।", "Send the quote first. Work starts once the customer accepts.")}</p>
          ) : (
            <SubmitButton className="btn-primary h-16 w-full text-lg" pendingText="…">{workerButton(flow, next, locale)}</SubmitButton>
          )}
          {rental && open ? <p className="mt-2 text-center text-xs text-muted-foreground">{pick(locale, "ভাড়ার ট্রিপ: পৌঁছে 'কাজ শুরু' চাপুন, ট্রিপ শেষে 'কাজ শেষ'", "Rental trip: tap 'Start work' at pickup and 'Job done' when the trip ends.")}</p> : null}
        </ActionForm>
      ) : null}

      {quoteNeeded ? (
        <Section title={pick(locale, "দাম পাঠান", "Send a quote")}>
          {b.quoteStatus === "SENT" ? <p className="mb-2 text-sm text-muted-foreground">{pick(locale, `${taka(b.quoteAmount ?? 0, locale)} পাঠানো হয়েছে, কাস্টমারের উত্তরের অপেক্ষায়। বদলাতে চাইলে নতুন দাম দিন।`, `${taka(b.quoteAmount ?? 0, locale)} sent; waiting for the customer. Send a new amount to change it.`)}</p> : null}
          <ActionForm action={sendQuoteAction} className="flex gap-2">
            <input type="hidden" name="code" value={b.code} />
            <input name="amount" type="number" inputMode="numeric" min={50} max={500000} required className="field w-32" placeholder="৳" />
            <input name="note" className="field flex-1" placeholder={pick(locale, "কী কী লাগবে (ঐচ্ছিক)", "What's included (optional)")} maxLength={300} />
            <SubmitButton className="btn-soft shrink-0 px-4">{pick(locale, "পাঠান", "Send")}</SubmitButton>
          </ActionForm>
        </Section>
      ) : null}

      {usesQuantity(b.pricing) && open ? (
        <Section title={pick(locale, `আসল ${unitLabel(b.pricing, locale)}`, `Actual ${unitLabel(b.pricing, locale)}`)}>
          <ActionForm action={setQuantityAction} resetOnSuccess={false} className="flex gap-2">
            <input type="hidden" name="code" value={b.code} />
            <input name="quantity" type="number" step="0.5" min={0.5} max={500} defaultValue={b.quantity} className="field w-32" />
            <SubmitButton className="btn-soft shrink-0 px-4">{pick(locale, "আপডেট", "Update")}</SubmitButton>
          </ActionForm>
          <p className="mt-2 text-xs text-muted-foreground">{pick(locale, "কাপড় মেপে বা কাজ দেখে আসল পরিমাণ লিখুন; বিল সেই অনুযায়ী হবে।", "Enter the real amount after weighing or seeing the job; the bill follows it.")}</p>
        </Section>
      ) : null}

      {b.status === "COMPLETED" && b.paymentStatus !== "PAID" ? (
        <Section title={pick(locale, `টাকা নিন: ${taka(b.finalPrice ?? billFor(b), locale)}`, `Collect ${taka(b.finalPrice ?? billFor(b), locale)}`)}>
          <ActionForm action={recordPaymentAction} resetOnSuccess={false} className="space-y-2">
            <input type="hidden" name="code" value={b.code} />
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_PROVIDERS.map((p) => (
                <label key={p.id} className="chip cursor-pointer justify-center has-checked:border-brand has-checked:bg-brand has-checked:text-white">
                  <input type="radio" name="method" value={p.id} defaultChecked={p.id === b.paymentMethod} className="sr-only" />
                  {locale === "bn" ? p.labelBn : p.label}
                </label>
              ))}
            </div>
            <input name="reference" className="field" placeholder={pick(locale, "বিকাশ/নগদ TrxID (ক্যাশ হলে ফাঁকা)", "bKash/Nagad TrxID (blank for cash)")} maxLength={40} />
            <SubmitButton>{pick(locale, "টাকা নেওয়া হয়েছে", "Payment received")}</SubmitButton>
          </ActionForm>
        </Section>
      ) : null}

      {pendingRequests.length ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800">{pick(locale, "অফিসের অনুমোদনের অপেক্ষায়:", "Waiting for office approval:")} {pendingRequests.map((r) => (r.kind === "EXTRA" ? pick(locale, `এক্সট্রা চার্জ ${taka(r.amount, locale)}`, `extra charge ${taka(r.amount, locale)}`) : pick(locale, "বাতিল", "cancellation"))).join(", ")}</p>
      ) : null}

      {open ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Section title={pick(locale, "এক্সট্রা চার্জ চান", "Ask for an extra charge")}>
            <ActionForm action={requestExtraAction} className="space-y-2">
              <input type="hidden" name="code" value={b.code} />
              <input name="amount" type="number" inputMode="numeric" min={1} max={500000} required className="field" placeholder="৳" />
              <input name="note" className="field" required minLength={3} maxLength={200} placeholder={pick(locale, "কীসের জন্য (পার্টস, বাড়তি দূরত্ব…)", "What for (parts, extra distance…)")} />
              <SubmitButton className="btn-soft w-full">{pick(locale, "এক্সট্রা চার্জ চাই", "Request extra")}</SubmitButton>
            </ActionForm>
            <p className="mt-2 text-xs text-muted-foreground">{pick(locale, "HANDYO অফিস অনুমোদন দিলে কাস্টমারের বিলে যোগ হবে।", "Added to the customer's bill once the HANDYO office approves.")}</p>
          </Section>
          <Section title={pick(locale, "বাতিল করতে চান?", "Need to cancel?")}>
            <ActionForm action={requestCancelAction} className="space-y-2">
              <input type="hidden" name="code" value={b.code} />
              <input name="note" className="field" required minLength={3} maxLength={200} placeholder={pick(locale, "কেন বাতিল?", "Why?")} />
              <SubmitButton className="btn-danger w-full">{pick(locale, "বাতিল চাই", "Request cancel")}</SubmitButton>
            </ActionForm>
            <p className="mt-2 text-xs text-muted-foreground">{pick(locale, "সব বাতিল HANDYO অফিসের অনুমোদনে হয়।", "Every cancellation goes through the HANDYO office.")}</p>
          </Section>
        </div>
      ) : null}

      <Section title={pick(locale, "অবস্থা", "Status")}>
        <Timeline flow={flow} status={b.status} events={b.events} locale={locale} showHistory={false} />
      </Section>

      <Section title={pick(locale, "কাজের বিস্তারিত", "Job details")}>
        <BookingFacts booking={b} locale={locale} showCustomer={isShip} shipCounter={shipCounter} shipCounterBn={shipSettings?.shipCounterBn} />
      </Section>

      {open || b.status === "COMPLETED" ? (
        <Section title={pick(locale, "কাজের ছবি", "Job photos")}>
          <div className="grid grid-cols-2 gap-2">
            {(["BEFORE", "AFTER"] as const).map((kind) => (
              <ActionForm key={kind} action={uploadPhotosAction}>
                <input type="hidden" name="code" value={b.code} />
                <input type="hidden" name="kind" value={kind} />
                <label className="btn-ghost w-full cursor-pointer">
                  <Camera className="size-4" /> {kind === "BEFORE" ? pick(locale, "আগের ছবি", "Before") : pick(locale, "পরের ছবি", "After")}
                  <input type="file" name="photos" accept="image/*" capture="environment" multiple className="sr-only" />
                </label>
                <SubmitButton className="btn-soft mt-2 h-10 w-full text-sm">{pick(locale, "আপলোড", "Upload")}</SubmitButton>
              </ActionForm>
            ))}
          </div>
        </Section>
      ) : null}

      <Section title={pick(locale, "চ্যাট", "Chat")}>
        <MessageList messages={thread.messages} me={user.id} locale={locale} empty={pick(locale, "কাস্টমার বা অফিসকে কিছু জানাতে এখানে লিখুন।", "Message the customer or the office here.")} />
        <Composer sticky={false} action={sendBookingMessageAction} fields={{ code: b.code }} placeholder={pick(locale, "বার্তা লিখুন…", "Write a message…")} />
      </Section>
    </div>
  )
}
