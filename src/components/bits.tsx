import Link from "next/link"
import { BadgeCheck, ChevronLeft, FileText, MessageSquareText, ShieldCheck, Wallet } from "lucide-react"
import type { Locale } from "@/lib/format"
import { taka } from "@/lib/format"
import { flowFor, statusText, statusTone } from "@/lib/booking-flow"

export function PageHeader({ title, sub, back, action }: { title: string; sub?: string; back?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-start gap-2 md:mb-5 md:gap-3">
      {back ? (
        <Link href={back} aria-label="Back" className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-paper ring-1 ring-line transition hover:ring-brand/40 md:size-10">
          <ChevronLeft className="size-4 md:size-5" />
        </Link>
      ) : null}
      <div className="min-w-0 flex-1">
        <h1 className="display text-lg font-extrabold leading-snug text-ink md:text-3xl">{title}</h1>
        {sub ? <p className="mt-0.5 text-[0.82rem] leading-snug text-muted-foreground sm:text-sm md:mt-1">{sub}</p> : null}
      </div>
      {action}
    </div>
  )
}

/** `flow` is the category flow ("STAY" reads as resort wording). */
export function StatusPill({ status, locale, className = "", flow }: { status: string; locale: Locale; className?: string; flow?: string }) {
  return <span className={`pill ${statusTone(status)} ${className}`}>{statusText(status, locale, flow ? flowFor(flow) : undefined)}</span>
}

export function Money({ value, locale, className = "" }: { value: number; locale: Locale; className?: string }) {
  return <span className={`tabular-nums ${className}`}>{taka(value, locale)}</span>
}

export function EmptyState({ title, body, href, action }: { title: string; body?: string; href?: string; action?: string }) {
  return (
    <div className="card px-6 py-12 text-center">
      <p className="text-lg font-extrabold text-ink">{title}</p>
      {body ? <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{body}</p> : null}
      {href && action ? (
        <Link href={href} className="btn-primary mt-5 inline-flex">
          {action}
        </Link>
      ) : null}
    </div>
  )
}

export function Section({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-3 md:p-5 ${className}`}>
      {title || action ? (
        <div className="mb-2.5 flex items-center justify-between gap-2 md:mb-3 md:gap-3">
          {title ? <h2 className="display text-base font-extrabold text-ink md:text-lg">{title}</h2> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  )
}

export function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-[0.92rem] md:gap-4 md:py-2 md:text-[15px]">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-semibold text-ink">{children}</span>
    </div>
  )
}

export function Avatar({ name, src, size = 44 }: { name: string; src?: string; size?: number }) {
  const initial = name.trim().charAt(0) || "?"
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name} width={size} height={size} className="shrink-0 rounded-full object-cover ring-1 ring-line" style={{ width: size, height: size }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-full bg-brand-soft font-extrabold text-brand" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {initial}
    </span>
  )
}

export function Photos({ photos, locale, docLabel }: { photos: Array<{ id: string; path: string; kind: string }>; locale: Locale; docLabel?: string }) {
  if (!photos.length) return null
  const label = (kind: string) =>
    kind === "BEFORE"
      ? (locale === "bn" ? "আগে" : "Before")
      : kind === "AFTER"
        ? (locale === "bn" ? "পরে" : "After")
        : docLabel || (locale === "bn" ? "কাস্টমারের ছবি" : "Customer")
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {photos.map((p) => {
        const isPdf = p.path.toLowerCase().endsWith(".pdf")
        return (
          <a key={p.id} href={`/api/uploads/${p.path}`} target="_blank" rel="noreferrer" className="relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-xl bg-brand-soft/60 text-brand ring-1 ring-line transition hover:ring-brand">
            {isPdf ? (
              <div className="flex flex-col items-center gap-1.5 px-2 text-center">
                <FileText className="size-8 text-brand" aria-hidden />
                <span className="text-[11px] font-extrabold text-ink">{locale === "bn" ? "PDF খুলুন" : "Open PDF"}</span>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/uploads/${p.path}`} alt={label(p.kind)} className="size-full object-cover" loading="lazy" />
            )}
            <span className="absolute bottom-1 left-1 rounded-md bg-ink/75 px-1.5 py-0.5 text-[10px] font-bold text-white">{isPdf ? "PDF" : label(p.kind)}</span>
          </a>
        )
      })}
    </div>
  )
}

/** Three small trust points under a price card: verified, fixed price, pay at the end, chat. */
export function TrustStrip({ locale, items }: { locale: Locale; items?: Array<[string, string]> }) {
  const bn = locale === "bn"
  const rows: Array<[typeof ShieldCheck, string, string]> = items
    ? items.map(([a, b], i) => [[ShieldCheck, BadgeCheck, Wallet, MessageSquareText][i % 4], a, b])
    : [
        [ShieldCheck, bn ? "যাচাই করা" : "Verified", bn ? "HANDYO অফিস দেখে অনুমোদন দেয়" : "Approved by the HANDYO office"],
        [BadgeCheck, bn ? "দাম আগেই লেখা" : "Price up front", bn ? "লুকানো চার্জ নেই" : "No hidden charges"],
        [Wallet, bn ? "পরে পেমেন্ট" : "Pay at the end", bn ? "ক্যাশ / বিকাশ / নগদ" : "Cash / bKash / Nagad"],
        [MessageSquareText, bn ? "অ্যাপে চ্যাট" : "In-app chat", bn ? "অফিস ও পার্টনারের সাথে" : "With office and partner"],
      ]
  return (
    <ul className="grid grid-cols-2 gap-2">
      {rows.map(([Icon, title, body]) => (
        <li key={title} className="flex items-start gap-2 rounded-xl bg-paper p-2.5 ring-1 ring-line md:rounded-2xl md:p-3">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand md:size-8 md:rounded-xl" aria-hidden><Icon className="size-3.5 md:size-4" /></span>
          <span className="min-w-0">
            <span className="block text-[0.84rem] font-extrabold leading-tight text-ink md:text-[13px]">{title}</span>
            <span className="block text-[0.76rem] leading-snug text-muted-foreground md:text-[11px]">{body}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
