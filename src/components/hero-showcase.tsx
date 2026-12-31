"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react"
import type { Locale } from "@/lib/format"

export type ShowcaseItem = {
  slug: string
  name: string
  nameBn: string
  image: string
  /** Optional eyebrow label; defaults to "ফিচার্ড সেবা" / "Featured service". */
  badge?: string
  /** "৳250/job" style line, already localised; null means "quote after visit". */
  priceLine: string | null
  blurb: string
}

const INTERVAL = 4200

/**
 * Interactive featured-services showcase on the hero:
 * - Touch swipe left/right on phones
 * - Animated progress fill on the active indicator pill
 * - Subtle zoom on active slide, priority loading for slide 0 (LCP)
 * - Pauses on hover/focus and honours prefers-reduced-motion
 */
export function HeroShowcase({ items, locale }: { items: ShowcaseItem[]; locale: Locale }) {
  const bn = locale === "bn"
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduced = useRef(false)
  const touchX = useRef<number | null>(null)

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    reduced.current = mq.matches
    const onChange = () => {
      reduced.current = mq.matches
    }
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  useEffect(() => {
    if (paused || items.length < 2 || reduced.current) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % items.length), INTERVAL)
    return () => window.clearInterval(id)
  }, [paused, items.length])

  if (!items.length) return null
  const go = (n: number) => setIndex(((n % items.length) + items.length) % items.length)

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null
        setPaused(true)
      }}
      onTouchEnd={(e) => {
        const start = touchX.current
        const end = e.changedTouches[0]?.clientX ?? null
        touchX.current = null
        setPaused(false)
        if (start === null || end === null) return
        const dx = end - start
        if (Math.abs(dx) > 36) go(dx < 0 ? index + 1 : index - 1)
      }}
      aria-roledescription="carousel"
      aria-label={bn ? "ফিচার্ড সেবা" : "Featured services"}
    >
      <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-white/10 shadow-[0_24px_60px_rgba(3,12,30,0.45)] ring-1 ring-white/25 sm:aspect-[5/3] lg:rounded-3xl lg:shadow-[0_24px_60px_rgba(3,12,30,0.5)]">
        <div
          className="flex h-full transition-transform duration-700 ease-[cubic-bezier(.22,.61,.36,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {items.map((c, i) => {
            const active = i === index
            return (
              <Link
                key={c.slug}
                href={`/services/${c.slug}`}
                className="group relative h-full w-full shrink-0 overflow-hidden outline-none"
                aria-hidden={!active}
                tabIndex={active ? 0 : -1}
                aria-label={`${bn ? c.nameBn : c.name}${c.priceLine ? ` · ${c.priceLine}` : ""}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={c.image}
                  alt=""
                  className={`absolute inset-0 h-full w-full object-cover transition-transform duration-[4200ms] ease-out ${active ? "scale-[1.04]" : "scale-100"}`}
                  loading={i === 0 ? "eager" : "lazy"}
                  decoding={i === 0 ? "sync" : "async"}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  draggable={false}
                />
                {c.priceLine ? (
                  <span className="absolute top-3 right-3 hidden max-w-[70%] items-center gap-1 truncate rounded-full bg-[#06152e]/80 px-3 py-1 text-[11px] font-extrabold text-amber-300 ring-1 ring-white/20 backdrop-blur-md sm:inline-flex">
                    <Sparkles className="size-3 shrink-0" aria-hidden /> <span className="truncate">{c.priceLine}</span>
                  </span>
                ) : null}
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#051024]/95 via-[#051024]/65 to-transparent px-3 pt-9 pb-2.5 text-white sm:px-4 sm:pt-12 sm:pb-3.5">
                  <span className="inline-flex items-center gap-1 text-[9.5px] font-bold tracking-wider text-amber-300 uppercase sm:text-[10.5px]">
                    {c.badge ?? (bn ? "ফিচার্ড সেবা" : "Featured service")}
                  </span>
                  <span className="display mt-0.5 block truncate text-[1.05rem] leading-snug sm:text-2xl">{bn ? c.nameBn : c.name}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[0.84rem] font-bold text-white/90 sm:mt-1 sm:text-xs">
                    <span className="truncate">{c.priceLine ?? (bn ? "দেখে দাম জানাই" : "Quote after a visit")}</span>
                    <span className="text-white/50">·</span>
                    <span className="inline-flex shrink-0 items-center gap-0.5 text-cyan transition-transform group-hover:translate-x-0.5">
                      {bn ? "বুক করুন" : "Book now"} <ArrowRight className="size-3 sm:size-3.5" aria-hidden />
                    </span>
                  </span>
                </span>
              </Link>
            )
          })}
        </div>
        {items.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label={bn ? "আগেরটা" : "Previous"}
              className="absolute top-[34%] left-2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white ring-1 ring-white/15 backdrop-blur-md transition hover:bg-black/65 sm:top-1/2 sm:left-2.5 sm:size-9"
            >
              <ChevronLeft className="size-4 sm:size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label={bn ? "পরেরটা" : "Next"}
              className="absolute top-[34%] right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white ring-1 ring-white/15 backdrop-blur-md transition hover:bg-black/65 sm:top-1/2 sm:right-2.5 sm:size-9"
            >
              <ChevronRight className="size-4 sm:size-5" />
            </button>
          </>
        ) : null}
      </div>
      {items.length > 1 ? (
        <div className="mt-2 flex items-center justify-center gap-1.5 sm:mt-3" role="tablist" aria-label={bn ? "স্লাইড" : "Slides"}>
          {items.map((c, i) => {
            const active = i === index
            return (
              <button
                key={c.slug}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={bn ? c.nameBn : c.name}
                onClick={() => go(i)}
                className={`relative h-1.5 overflow-hidden rounded-full transition-all ${active ? "w-8 bg-white/30" : "w-2 bg-white/35 hover:bg-white/65"}`}
              >
                {active ? <span key={`${index}-${paused}`} className={`absolute inset-0 rounded-full bg-amber-300 ${paused ? "" : "slide-progress"}`} /> : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
