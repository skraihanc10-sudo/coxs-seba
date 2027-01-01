"use client"

import { useEffect, useId, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Search, Sparkles, X } from "lucide-react"
import type { Locale } from "@/lib/format"
import type { Hit } from "@/lib/search-shared"
import { hitPrice, hitSub, hitTitle, KIND_TEXT } from "@/lib/search-shared"

type Props = {
  locale: Locale
  /** Pre-filled text (the services page). */
  initial?: string
  /** "hero" is the white box on the blue banner; "plain" is the paper box on inner pages. */
  variant?: "hero" | "plain"
  buttonText: string
}

const POPULAR_BN = ["সেন্ট মার্টিন", "চান্দের গাড়ি", "রিসোর্ট", "শুঁটকি", "আচার", "লন্ড্রি", "ওয়াইফাই", "ইলেকট্রিশিয়ান", "প্লাম্বার", "বাসা পরিষ্কার", "এসি ও ফ্রিজ", "শিফটিং", "কাজের লোক"]
const POPULAR_EN = ["Saint Martin", "Chander gari", "Resort", "Dried fish", "Pickles", "Laundry", "WiFi", "Electrician", "Plumber", "Cleaning", "AC & fridge", "Moving", "Helpers"]

/**
 * Search box with live suggestions + 1-tap popular quick searches when focused empty.
 */
export function SearchBox({ locale, initial = "", variant = "plain", buttonText }: Props) {
  const bn = locale === "bn"
  const router = useRouter()
  const listId = useId()
  const [q, setQ] = useState(initial)
  const [hits, setHits] = useState<Hit[]>([])
  const [suggested, setSuggested] = useState(false)
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const box = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const seq = useRef(0)

  useEffect(() => {
    const text = q.trim()
    const id = ++seq.current
    if (text.length < 2) return
    const t = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(text)}`)
        const data = (await res.json()) as { hits: Hit[]; suggested: boolean }
        if (id !== seq.current) return
        setHits(data.hits)
        setSuggested(data.suggested)
        setActive(-1)
      } catch {
        /* network hiccup: keep the last list */
      } finally {
        if (id === seq.current) setLoading(false)
      }
    }, 160)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDoc)
    return () => document.removeEventListener("mousedown", onDoc)
  }, [])

  const trimmed = q.trim()
  const showPopular = open && trimmed.length < 2
  const showHits = open && trimmed.length >= 2 && hits.length > 0
  const show = showPopular || showHits

  const go = (h: Hit) => {
    setOpen(false)
    router.push(h.href)
  }
  const pickTerm = (term: string) => {
    setQ(term)
    setOpen(true)
    inputRef.current?.focus()
  }
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showHits) {
      if (e.key === "Escape") setOpen(false)
      return
    }
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActive((a) => (a + 1) % hits.length)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActive((a) => (a <= 0 ? hits.length - 1 : a - 1))
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault()
      go(hits[active])
    } else if (e.key === "Escape") {
      setOpen(false)
    }
  }

  const hero = variant === "hero"
  const popular = bn ? POPULAR_BN : POPULAR_EN

  return (
    <div ref={box} className="relative max-w-xl">
      <form
        action="/services"
        role="search"
        className={
          hero
            ? "flex items-center gap-1 rounded-xl bg-white p-1 shadow-[0_16px_40px_rgba(3,12,30,0.32)] ring-3 ring-white/15 transition focus-within:ring-amber-300/45 md:gap-1.5 md:rounded-2xl md:p-1.5 md:ring-4"
            : "flex items-center gap-1.5 rounded-2xl bg-paper p-1.5 shadow-xs ring-1 ring-line transition focus-within:ring-2 focus-within:ring-brand/40"
        }
        onSubmit={() => setOpen(false)}
      >
        {loading && trimmed.length >= 2 ? (
          <Loader2 className="ml-2 size-3.5 shrink-0 animate-spin text-brand md:ml-3 md:size-4" aria-hidden />
        ) : (
          <Search className="ml-2 size-3.5 shrink-0 text-muted-foreground md:ml-3 md:size-4" aria-hidden />
        )}
        <input
          ref={inputRef}
          name="q"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          autoComplete="off"
          role="combobox"
          aria-expanded={show}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label={bn ? "সেবা খুঁজুন" : "Search services"}
          placeholder={bn ? "কী লাগবে? যেমন: চান্দের গাড়ি, রিসোর্ট, শুঁটকি, এসি" : "What do you need? e.g. chander gari, resort, dried fish, AC"}
          className={`h-7 min-w-0 flex-1 bg-transparent text-[11px] outline-none md:h-10 md:text-[14px] ${hero ? "text-ink placeholder:text-muted-foreground" : ""}`}
        />
        {q ? (
          <button
            type="button"
            onClick={() => {
              setQ("")
              setHits([])
              inputRef.current?.focus()
            }}
            aria-label={bn ? "মুছুন" : "Clear"}
            className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-canvas hover:text-ink md:size-8"
          >
            <X className="size-3 md:size-4" />
          </button>
        ) : null}
        <button className={`${hero ? "btn-primary" : "btn-soft"} h-7 shrink-0 rounded-lg px-2.5 text-[10.5px] md:h-10 md:rounded-xl md:px-4 md:text-[13px]`}>{buttonText}</button>
      </form>

      {showPopular ? (
        <div id={listId} className="absolute inset-x-0 top-full z-40 mt-2 rounded-2xl bg-white p-3 text-ink shadow-[0_20px_48px_rgba(6,21,46,0.22)] ring-1 ring-line">
          <p className="mb-2 flex items-center gap-1.5 px-1 text-[11px] font-extrabold tracking-wide text-muted-foreground uppercase">
            <Sparkles className="size-3.5 text-amber-500" aria-hidden /> {bn ? "সবচেয়ে বেশি খোঁজা হচ্ছে" : "Popular searches"}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {popular.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => pickTerm(term)}
                className="rounded-full bg-canvas px-3 py-1.5 text-xs font-bold text-ink ring-1 ring-line transition hover:bg-brand-soft hover:text-brand hover:ring-brand/30"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {showHits ? (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-40 mt-2 max-h-[22rem] overflow-auto rounded-2xl bg-white p-1.5 text-ink shadow-[0_20px_48px_rgba(6,21,46,0.22)] ring-1 ring-line">
          {suggested ? (
            <li className="px-3 pt-1.5 pb-1 text-[11px] font-extrabold uppercase tracking-wide text-muted-foreground">
              {bn ? "ঠিক এমন কিছু পাইনি · আমাদের কাছে আছে" : "No exact match · we do have"}
            </li>
          ) : null}
          {hits.map((h, i) => (
            <li key={`${h.kind}-${h.id}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(h)}
                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${i === active ? "bg-brand-soft" : "hover:bg-canvas"}`}
              >
                {h.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={h.image} alt="" loading="lazy" decoding="async" className="size-11 shrink-0 rounded-lg object-cover ring-1 ring-line" />
                ) : (
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand" aria-hidden><Search className="size-4" /></span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold">{hitTitle(h, locale)}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {bn ? KIND_TEXT[h.kind].bn : KIND_TEXT[h.kind].en}
                    {hitSub(h, locale) ? ` · ${hitSub(h, locale)}` : ""}
                  </span>
                </span>
                {hitPrice(h, locale) ? <span className="shrink-0 text-xs font-extrabold text-brand">{hitPrice(h, locale)}</span> : null}
              </button>
            </li>
          ))}
          <li className="border-t border-line/70 px-3 pt-2 pb-1.5 mt-1">
            <button type="button" onClick={() => router.push(`/services?q=${encodeURIComponent(trimmed)}`)} className="text-xs font-bold text-brand hover:underline">
              {bn ? `“${trimmed}” এর সব ফলাফল দেখুন →` : `See all results for “${trimmed}” →`}
            </button>
          </li>
        </ul>
      ) : null}
    </div>
  )
}
