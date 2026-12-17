import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { CalendarClock, MessageCircle, XCircle } from "lucide-react"
import { requireUser, getLocale } from "@/lib/auth"
import { privateMeta } from "@/lib/seo"
import { BOOKING_DAYS, flowOf, SLOTS } from "@/lib/bookings"
import { customerCanChange } from "@/lib/booking-flow"
import { AppError } from "@/lib/errors"
import { formatDay, taka, upcomingDays } from "@/lib/format"
import { named, pick } from "@/lib/i18n"
import { bookingChat } from "@/lib/support"
import { getSettings } from "@/lib/settings"
import { answerQuoteAction, rescheduleAction, reviewAction } from "@/actions/booking"
import { requestCancelAction } from "@/actions/partners"
import { requestsOf } from "@/lib/partners"
import { sendBookingMessageAction } from "@/actions/support"
import { PageHeader, Section, StatusPill } from "@/components/bits"
import { ClearCart } from "@/components/clear-cart"
import { ActionForm, Stars, SubmitButton } from "@/components/forms"
import { Composer, MessageList } from "@/components/chat-pane"
import { Timeline } from "@/components/booking/timeline"
import { BookingFacts, WorkerCard } from "@/components/booking/details"

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const [{ code }, locale] = await Promise.all([params, getLocale()])
  return privateMeta(pick(locale, `বুকিং ${code}`, `Booking ${code}`))
}

export default async function BookingPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ new?: string; more?: string }> }) {
  const [{ code }, { new: fresh, more = "" }, locale] = await Promise.all([params, searchParams, getLocale()])
  const user = await requireUser(["CUSTOMER"], `/bookings/${code}`)
  let data
  try {
    data = await bookingChat(user, code)
  } catch (error) {
    if (error instanceof AppError) notFound()
    throw error
  }
  const { booking: b, thread } = data
  const shipTicket = b.category.slug === "saint-martin-ship"
  const [requestsList, shipSettings] = await Promise.all([
    requestsOf(b.id),
    shipTicket ? getSettings("shop_coxs_sadar") : Promise.resolve(null),
  ])
  const cancelPending = requestsList.some((r) => r.kind === "CANCEL" && r.status === "PENDING")
  const shipCounter = shipSettings ? (locale === "bn" ? shipSettings.shipCounterBn : shipSettings.shipCounterEn) : undefined
  const flow = flowOf(b)
  const changeable = customerCanChange(b.status)

  return (
    <div className="mx-auto max-w-2xl">
      {b.category.flow === "SHOP" ? <ClearCart /> : null}
      {more ? (
        <p className="mb-4 rounded-2xl bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900">
          {pick(locale, "আলাদা দোকান থেকে নেওয়ায় আরও পার্সেল আছে: ", "Items from other stores ship separately: ")}
          {more.split(",").filter(Boolean).map((c) => <Link key={c} href={`/bookings/${c}`} className="mr-2 underline">{c}</Link>)}
        </p>
      ) : null}
      <PageHeader back="/bookings" title={named(locale, b.offering)} sub={`${b.code} · ${named(locale, b.category)} · ${named(locale, b.shop)}`} action={<StatusPill status={b.status} locale={locale} flow={b.category.flow} className="mt-1" />} />

      {fresh ? (
        <div className="mb-4 rounded-2xl bg-ok/10 px-4 py-3 text-sm font-bold text-emerald-900">
          {shipTicket
            ? pick(
                locale,
                "আপনার শিপ টিকিট বুকিং ও NID জমা হয়েছে! আমাদের টিম যাচাই করে ইমেইল ও হোয়াটসঅ্যাপে কনফার্মেশন পাঠিয়ে দেবে এবং আমাদের নির্ধারিত কাউন্টার থেকে মূল টিকিট সংগ্রহ করবেন।",
                "Your ship ticket booking & NID have been received! Our team will verify and send confirmation via WhatsApp & Email, and you'll collect your physical ticket from our designated counter.",
              )
            : pick(locale, "বুকিং হয়ে গেছে! আমরা শিগগিরই কর্মী ঠিক করে জানাব। এই পেজে লাইভ আপডেট পাবেন।", "Booked! We'll assign a worker shortly. Live updates show here.")}
        </div>
      ) : null}

      {b.quoteStatus === "SENT" && b.quoteAmount ? (
        <Section className="mb-4 border-l-4 border-l-brand">
          <p className="text-xs font-extrabold text-brand uppercase">{pick(locale, "দাম এসেছে", "Quote received")}</p>
          <p className="display mt-1 text-3xl font-extrabold text-ink">{taka(b.quoteAmount, locale)}{b.visitCharge ? <span className="text-sm font-semibold text-muted-foreground"> + {taka(b.visitCharge, locale)} {pick(locale, "ভিজিট", "visit")}</span> : null}</p>
          {b.quoteNote ? <p className="mt-1 text-sm text-muted-foreground">{b.quoteNote}</p> : null}
          <p className="mt-2 text-sm text-muted-foreground">{pick(locale, "মেনে নিলে কর্মী কাজ শুরু করবেন। না মানলে বুকিং বাতিল হবে।", "Accept and the worker starts. Decline and the booking is cancelled.")}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <ActionForm action={answerQuoteAction} resetOnSuccess={false}>
              <input type="hidden" name="code" value={b.code} />
              <input type="hidden" name="answer" value="accept" />
              <SubmitButton>{pick(locale, "মেনে নিলাম", "Accept")}</SubmitButton>
            </ActionForm>
            <ActionForm action={answerQuoteAction} resetOnSuccess={false}>
              <input type="hidden" name="code" value={b.code} />
              <input type="hidden" name="answer" value="decline" />
              <SubmitButton className="btn-ghost w-full">{pick(locale, "মানছি না", "Decline")}</SubmitButton>
            </ActionForm>
          </div>
        </Section>
      ) : null}

      <div className="space-y-4">
        <WorkerCard booking={b} locale={locale} />

        <Section title={pick(locale, "অবস্থা", "Status")}>
          <Timeline flow={flow} status={b.status} events={b.events} locale={locale} />
          {b.status === "CANCELLED" && b.cancelReason ? <p className="mt-3 text-sm text-danger">{pick(locale, "কারণ:", "Reason:")} {b.cancelReason}</p> : null}
        </Section>

        <Section title={pick(locale, "বিস্তারিত", "Details")}>
          <BookingFacts booking={b} locale={locale} shipCounter={shipCounter} shipCounterBn={shipSettings?.shipCounterBn} />
        </Section>

        {b.status === "COMPLETED" && !b.review ? (
          <Section title={pick(locale, "কেমন লাগল?", "How was it?")}>
            <ActionForm action={reviewAction} className="space-y-3">
              <input type="hidden" name="code" value={b.code} />
              <Stars />
              <textarea name="comment" className="field" placeholder={pick(locale, "দুই লাইনে লিখুন কাজটা কেমন হলো", "A couple of lines about the job")} required minLength={3} maxLength={1000} />
              <SubmitButton>{pick(locale, "রিভিউ দিন", "Submit review")}</SubmitButton>
            </ActionForm>
          </Section>
        ) : null}
        {b.review ? (
          <Section title={pick(locale, "আপনার রিভিউ", "Your review")}>
            <p className="text-amber-400">{"★".repeat(b.review.rating)}<span className="text-line">{"★".repeat(5 - b.review.rating)}</span></p>
            <p className="mt-1 text-[15px]">{b.review.comment}</p>
          </Section>
        ) : null}

        {changeable ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Section title={pick(locale, "সময় বদলান", "Reschedule")}>
              <ActionForm action={rescheduleAction} resetOnSuccess={false} className="space-y-3">
                <input type="hidden" name="code" value={b.code} />
                <select name="visitDate" defaultValue={b.visitDate} className="field">
                  {upcomingDays(BOOKING_DAYS).map((d) => <option key={d} value={d}>{formatDay(d, locale)}</option>)}
                </select>
                <select name="visitSlot" defaultValue={b.visitSlot} className="field">
                  {SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <SubmitButton className="btn-soft w-full"><CalendarClock className="size-4" /> {pick(locale, "নতুন সময় সেভ করুন", "Save new time")}</SubmitButton>
              </ActionForm>
            </Section>
            <Section title={pick(locale, "বাতিল করুন", "Cancel")}>
              {cancelPending ? (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">{pick(locale, "বাতিলের অনুরোধ অফিসে গেছে; সিদ্ধান্ত হলে নোটিশ পাবেন।", "Your cancellation request is with the office; you'll get a notice once decided.")}</p>
              ) : (
                <ActionForm action={requestCancelAction} resetOnSuccess={false} className="space-y-3">
                  <input type="hidden" name="code" value={b.code} />
                  <input name="note" className="field" placeholder={pick(locale, "কেন বাতিল করছেন?", "Why are you cancelling?")} required minLength={3} maxLength={200} />
                  <SubmitButton className="btn-danger w-full"><XCircle className="size-4" /> {pick(locale, "বাতিলের অনুরোধ পাঠান", "Request cancellation")}</SubmitButton>
                  <p className="text-xs text-muted-foreground">{pick(locale, "HANDYO অফিস দেখে বাতিল করবে।", "The HANDYO office reviews and cancels.")}</p>
                </ActionForm>
              )}
            </Section>
          </div>
        ) : null}

        <Section title={pick(locale, "চ্যাট", "Chat")} action={<MessageCircle className="size-4 text-muted-foreground" />}>
          <p className="mb-3 text-xs text-muted-foreground">{b.category.flow === "RENTAL" ? pick(locale, "গাড়ির মালিক/ড্রাইভার আর কাস্টমার কেয়ার দুজনেই এই চ্যাট দেখেন।", "The vehicle owner/driver and customer care both see this chat.") : pick(locale, "কর্মী আর কাস্টমার কেয়ার দুজনেই এই চ্যাট দেখেন।", "Both your worker and customer care see this chat.")}</p>
          <MessageList messages={thread.messages} me={user.id} locale={locale} empty={pick(locale, "কোনো প্রশ্ন থাকলে এখানে লিখুন।", "Ask anything about this booking here.")} />
          <Composer sticky={false} action={sendBookingMessageAction} fields={{ code: b.code }} placeholder={pick(locale, "বার্তা লিখুন…", "Write a message…")} />
        </Section>
      </div>
    </div>
  )
}
